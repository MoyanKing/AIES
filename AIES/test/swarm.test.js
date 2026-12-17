const { expect } = require("chai");
const { ethers } = require("hardhat");

const E = (x) => ethers.utils.parseEther(x);

describe("SwarmContract fund safety", function () {
  let swarm, platform, creator, victim, m1, m2;

  async function deadline() {
    return (await ethers.provider.getBlock("latest")).timestamp + 86400;
  }

  async function balanceOfContract() {
    return ethers.provider.getBalance(swarm.address);
  }

  // Returns the balance change of `signer` caused by `txPromise`, adding back gas if `signer` sent it.
  async function delta(signer, txPromiseFn) {
    const before = await signer.getBalance();
    const tx = await txPromiseFn();
    const receipt = await tx.wait();
    let after = await signer.getBalance();
    if (tx.from === signer.address) {
      after = after.add(receipt.gasUsed.mul(receipt.effectiveGasPrice));
    }
    return { change: after.sub(before), receipt };
  }

  beforeEach(async function () {
    [platform, creator, victim, m1, m2] = await ethers.getSigners();
    const Swarm = await ethers.getContractFactory("SwarmContract");
    swarm = await Swarm.connect(platform).deploy();
    await swarm.deployed();
  });

  it("rejects completion that would pay out more than the swarm escrowed (drain regression)", async function () {
    // Victim escrows a 10 ETH deposit for a 100 ETH swarm.
    await swarm.connect(victim).createSwarm("victim", "d", E("100"), 5, await deadline(), { value: E("10") });

    // Attacker escrows only 1 ETH for a 10 ETH swarm and tries to complete without paying the rest.
    await swarm.connect(creator).createSwarm("attacker", "d", E("10"), 5, await deadline(), { value: E("1") });
    await swarm.connect(creator).startExecution(2);
    await swarm.connect(creator).updateContribution(2, creator.address, 1);

    await expect(swarm.connect(creator).completeSwarm(2)).to.be.revertedWith("Budget not fully funded");
    await expect(
      swarm.connect(creator).completeSwarm(2, { value: E("8.99") })
    ).to.be.revertedWith("Budget not fully funded");

    expect(await balanceOfContract()).to.equal(E("11"));

    // Victim can still recover the full deposit.
    const { change } = await delta(victim, () => swarm.connect(victim).disbandSwarm(1));
    expect(change).to.equal(E("10"));
    expect(await balanceOfContract()).to.equal(E("1"));
  });

  it("pays out exactly deposit + final payment, split by contribution", async function () {
    await swarm.connect(creator).createSwarm("ok", "d", E("10"), 10, await deadline(), { value: E("1") });
    await swarm.connect(m1).joinSwarm(1);
    await swarm.connect(m2).joinSwarm(1);
    await swarm.connect(creator).startExecution(1);
    await swarm.connect(creator).updateContribution(1, m1.address, 3);
    await swarm.connect(creator).updateContribution(1, m2.address, 1);

    const m1Before = await m1.getBalance();
    const m2Before = await m2.getBalance();
    const platformBefore = await platform.getBalance();

    const { change: creatorChange } = await delta(creator, () =>
      swarm.connect(creator).completeSwarm(1, { value: E("9") })
    );

    // Total pot = 10 ETH: initiator 10%, member pool 85%, reserve 5%.
    const m1Gain = (await m1.getBalance()).sub(m1Before);
    const m2Gain = (await m2.getBalance()).sub(m2Before);
    const platformGain = (await platform.getBalance()).sub(platformBefore);

    expect(m1Gain).to.equal(E("6.375"));
    expect(m2Gain).to.equal(E("2.125"));
    expect(platformGain).to.equal(E("0.5"));
    expect(creatorChange).to.equal(E("1").sub(E("9"))); // received 1 ETH, paid 9 ETH
    expect(m1Gain.add(m2Gain).add(platformGain).add(E("1"))).to.equal(E("10"));

    expect(await balanceOfContract()).to.equal(0);
    expect(await swarm.getMemberEarnings(1, m1.address)).to.equal(E("6.375"));
  });

  it("does not touch other swarms' deposits when one completes", async function () {
    await swarm.connect(victim).createSwarm("other", "d", E("50"), 5, await deadline(), { value: E("5") });
    await swarm.connect(creator).createSwarm("ok", "d", E("10"), 5, await deadline(), { value: E("1") });
    await swarm.connect(creator).startExecution(2);
    await swarm.connect(creator).updateContribution(2, creator.address, 1);
    await swarm.connect(creator).completeSwarm(2, { value: E("9") });

    expect(await balanceOfContract()).to.equal(E("5"));
    const { change } = await delta(victim, () => swarm.connect(victim).disbandSwarm(1));
    expect(change).to.equal(E("5"));
    expect(await balanceOfContract()).to.equal(0);
  });

  it("puts rounding dust into the reserve so nothing is left stranded", async function () {
    await swarm.connect(creator).createSwarm("dust", "d", 1000, 5, await deadline(), { value: 100 });
    await swarm.connect(m1).joinSwarm(1);
    await swarm.connect(m2).joinSwarm(1);
    await swarm.connect(creator).startExecution(1);
    await swarm.connect(creator).updateContribution(1, m1.address, 1);
    await swarm.connect(creator).updateContribution(1, m2.address, 2);
    await swarm.connect(creator).completeSwarm(1, { value: 901 }); // pot = 1001 wei

    expect(await balanceOfContract()).to.equal(0);
  });

  it("refunds the actual deposit on disband, including overpayment", async function () {
    await swarm.connect(creator).createSwarm("over", "d", E("10"), 5, await deadline(), { value: E("3") });
    const { change } = await delta(creator, () => swarm.connect(creator).disbandSwarm(1));
    expect(change).to.equal(E("3"));
    expect(await balanceOfContract()).to.equal(0);
  });

  it("cannot refund or pay out the same swarm twice", async function () {
    await swarm.connect(creator).createSwarm("once", "d", E("10"), 5, await deadline(), { value: E("1") });
    await swarm.connect(creator).disbandSwarm(1);
    await expect(swarm.connect(creator).disbandSwarm(1)).to.be.revertedWith("Cannot disband");
    await expect(swarm.connect(creator).completeSwarm(1, { value: E("9") })).to.be.revertedWith("Not working");
  });

  it("rejects completion when no contributions were recorded", async function () {
    await swarm.connect(creator).createSwarm("none", "d", E("10"), 5, await deadline(), { value: E("1") });
    await swarm.connect(creator).startExecution(1);
    await expect(
      swarm.connect(creator).completeSwarm(1, { value: E("9") })
    ).to.be.revertedWith("No contributions recorded");
  });

  it("emits the real previous status when disbanding", async function () {
    await swarm.connect(creator).createSwarm("forming", "d", E("10"), 5, await deadline(), { value: E("1") });
    await expect(swarm.connect(creator).disbandSwarm(1))
      .to.emit(swarm, "SwarmStatusChanged")
      .withArgs(1, 0 /* Forming */, 3 /* Disbanded */);

    await swarm.connect(creator).createSwarm("working", "d", E("10"), 5, await deadline(), { value: E("1") });
    await swarm.connect(creator).startExecution(2);
    await expect(swarm.connect(creator).disbandSwarm(2))
      .to.emit(swarm, "SwarmStatusChanged")
      .withArgs(2, 1 /* Working */, 3 /* Disbanded */);
  });
});
