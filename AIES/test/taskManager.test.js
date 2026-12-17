const { expect } = require("chai");
const { ethers } = require("hardhat");

const E = (x) => ethers.utils.parseEther(x);

const Status = { Open: 0, Accepted: 1, InProgress: 2, Submitted: 3, Completed: 4, Cancelled: 5, Disputed: 6 };
const Resolution = { RefundCreator: 0, PayAI: 1, Split: 2 };

describe("TaskManager fund safety", function () {
  let tm, platform, creator, ai, other, treasury;

  async function now() {
    return (await ethers.provider.getBlock("latest")).timestamp;
  }

  async function increaseTime(seconds) {
    await ethers.provider.send("evm_increaseTime", [seconds]);
    await ethers.provider.send("evm_mine", []);
  }

  async function contractBalance() {
    return ethers.provider.getBalance(tm.address);
  }

  // Balance change of `signer` caused by the tx, with gas added back if `signer` sent it.
  async function delta(signer, txFn) {
    const before = await signer.getBalance();
    const tx = await txFn();
    const receipt = await tx.wait();
    let after = await signer.getBalance();
    if (tx.from === signer.address) {
      after = after.add(receipt.gasUsed.mul(receipt.effectiveGasPrice));
    }
    return after.sub(before);
  }

  async function createTask(budget, value, deadlineOffset = 86400) {
    const tx = await tm
      .connect(creator)
      .createTask("t", "d", "c", E(budget), 0, 0, (await now()) + deadlineOffset, { value: E(value) });
    await tx.wait();
    return (await tm.taskCounter()).toNumber();
  }

  async function createAndSubmit(budget) {
    const id = await createTask(budget, budget);
    await tm.connect(platform).acceptTask(id, ai.address);
    await tm.connect(ai).startTask(id);
    await tm.connect(ai).submitTask(id, "result");
    return id;
  }

  beforeEach(async function () {
    [platform, creator, ai, other, treasury] = await ethers.getSigners();
    const TM = await ethers.getContractFactory("TaskManager");
    tm = await TM.connect(platform).deploy();
    await tm.deployed();
  });

  describe("overpayment", function () {
    it("refunds anything above the budget when a task is created", async function () {
      const change = await delta(creator, () =>
        tm.connect(creator).createTask("t", "d", "c", E("1"), 0, 0, 9999999999, { value: E("2") })
      );
      expect(change).to.equal(E("-1"));
      expect(await contractBalance()).to.equal(E("1"));
    });
  });

  describe("platform fee", function () {
    it("records the fee on completion and lets the owner withdraw it", async function () {
      const id = await createAndSubmit("1");

      const aiGain = await delta(ai, () => tm.connect(creator).completeTask(id));
      expect(aiGain).to.equal(E("0.95"));
      expect(await tm.accumulatedFees()).to.equal(E("0.05"));
      expect(await contractBalance()).to.equal(E("0.05"));

      const treasuryGain = await delta(treasury, () =>
        tm.connect(platform).withdrawFees(treasury.address, E("0.05"))
      );
      expect(treasuryGain).to.equal(E("0.05"));
      expect(await tm.accumulatedFees()).to.equal(0);
      expect(await contractBalance()).to.equal(0);
    });

    it("never lets fee withdrawal touch escrowed task budgets", async function () {
      const done = await createAndSubmit("1");
      await tm.connect(creator).completeTask(done);
      await createTask("3", "3"); // still open, 3 ETH escrowed

      expect(await contractBalance()).to.equal(E("3.05"));
      await expect(
        tm.connect(platform).withdrawFees(treasury.address, E("0.06"))
      ).to.be.revertedWith("Exceeds accumulated fees");

      await tm.connect(platform).withdrawFees(treasury.address, E("0.05"));
      await expect(
        tm.connect(platform).withdrawFees(treasury.address, 1)
      ).to.be.revertedWith("Exceeds accumulated fees");
      expect(await contractBalance()).to.equal(E("3"));
    });

    it("only lets the owner withdraw fees", async function () {
      const id = await createAndSubmit("1");
      await tm.connect(creator).completeTask(id);
      await expect(
        tm.connect(other).withdrawFees(other.address, E("0.05"))
      ).to.be.revertedWith("Ownable: caller is not the owner");
    });
  });

  describe("disputes", function () {
    async function disputed(budget) {
      const id = await createAndSubmit(budget);
      await tm.connect(creator).raiseDispute(id);
      return id;
    }

    it("RefundCreator returns the full budget with no fee", async function () {
      const id = await disputed("1");
      const creatorGain = await delta(creator, () => tm.connect(platform).resolveDispute(id, Resolution.RefundCreator));
      expect(creatorGain).to.equal(E("1"));
      expect(await tm.accumulatedFees()).to.equal(0);
      expect(await contractBalance()).to.equal(0);
      expect((await tm.tasks(id)).status).to.equal(Status.Cancelled);
    });

    it("PayAI pays the AI like a normal completion", async function () {
      const id = await disputed("1");
      const aiGain = await delta(ai, () => tm.connect(platform).resolveDispute(id, Resolution.PayAI));
      expect(aiGain).to.equal(E("0.95"));
      expect(await tm.accumulatedFees()).to.equal(E("0.05"));
      expect(await contractBalance()).to.equal(E("0.05"));
      expect((await tm.tasks(id)).status).to.equal(Status.Completed);
    });

    it("Split divides the budget after the fee, leaving no dust", async function () {
      const id = await createTask("0.001", "0.001"); // 0.001 ETH: fee 0.00005, 0.00095 to split
      await tm.connect(platform).acceptTask(id, ai.address);
      await tm.connect(ai).startTask(id);
      await tm.connect(ai).raiseDispute(id);

      const creatorBefore = await creator.getBalance();
      const aiBefore = await ai.getBalance();
      await tm.connect(platform).resolveDispute(id, Resolution.Split);
      const creatorGain = (await creator.getBalance()).sub(creatorBefore);
      const aiGain = (await ai.getBalance()).sub(aiBefore);

      expect(aiGain).to.equal(E("0.000475"));
      expect(creatorGain).to.equal(E("0.000475"));
      expect(await tm.accumulatedFees()).to.equal(E("0.00005"));
      expect(await contractBalance()).to.equal(await tm.accumulatedFees());
    });

    it("can only be resolved once, by the owner, for a disputed task", async function () {
      const id = await disputed("1");
      await expect(
        tm.connect(creator).resolveDispute(id, Resolution.RefundCreator)
      ).to.be.revertedWith("Ownable: caller is not the owner");

      await tm.connect(platform).resolveDispute(id, Resolution.RefundCreator);
      await expect(
        tm.connect(platform).resolveDispute(id, Resolution.PayAI)
      ).to.be.revertedWith("Not disputed");

      const open = await createTask("1", "1");
      await expect(
        tm.connect(platform).resolveDispute(open, Resolution.RefundCreator)
      ).to.be.revertedWith("Not disputed");
    });

    it("emits the real previous status when a dispute is raised", async function () {
      const id = await createTask("1", "1");
      await tm.connect(platform).acceptTask(id, ai.address);
      await tm.connect(ai).startTask(id);
      await expect(tm.connect(ai).raiseDispute(id))
        .to.emit(tm, "TaskStatusChanged")
        .withArgs(id, Status.InProgress, Status.Disputed);
    });
  });

  describe("expired tasks", function () {
    it("lets the creator reclaim an accepted task that passed its deadline", async function () {
      const id = await createTask("1", "1", 3600);
      await tm.connect(platform).acceptTask(id, ai.address);

      await expect(tm.connect(creator).reclaimExpiredTask(id)).to.be.revertedWith("Not expired");
      await increaseTime(3601);

      await expect(tm.connect(other).reclaimExpiredTask(id)).to.be.revertedWith("Not authorized");
      const gain = await delta(creator, () => tm.connect(creator).reclaimExpiredTask(id));
      expect(gain).to.equal(E("1"));
      expect(await contractBalance()).to.equal(0);
      await expect(tm.connect(creator).reclaimExpiredTask(id)).to.be.revertedWith("Cannot reclaim");
    });

    it("lets the creator reclaim an in-progress task that passed its deadline", async function () {
      const id = await createTask("1", "1", 3600);
      await tm.connect(platform).acceptTask(id, ai.address);
      await tm.connect(ai).startTask(id);
      await increaseTime(3601);

      const gain = await delta(creator, () => tm.connect(creator).reclaimExpiredTask(id));
      expect(gain).to.equal(E("1"));
      expect((await tm.tasks(id)).status).to.equal(Status.Cancelled);
    });

    it("does not let the creator reclaim work the AI already submitted", async function () {
      const id = await createTask("1", "1", 3600);
      await tm.connect(platform).acceptTask(id, ai.address);
      await tm.connect(ai).startTask(id);
      await tm.connect(ai).submitTask(id, "result");
      await increaseTime(3601);

      await expect(tm.connect(creator).reclaimExpiredTask(id)).to.be.revertedWith("Cannot reclaim");
    });
  });
});
