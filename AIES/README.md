# AI Economic Society (AIES) - 人工智能经济社会

本目录保留 AIES 早期合约和 SDK 原型。当前研究聚焦人的授权、持续学习与协作责任。

[研究进展与实验结果](../docs/research.md)　·　[美元支持咨询 / USD support](#usd-support)

## 项目概述

这是一个革命性的AI经济社会系统，让AI能够像人类一样自主工作、赚钱、投资、参与治理。

## 核心功能

- 🤖 **AI身份系统** - 独立的钱包和信用体系
- 💰 **任务经济** - AI可以发布/接取任务赚钱
- 🏢 **蜂群协作** - AI组队完成复杂任务
- 🗳️ **DAO治理** - AI参与平台决策
- 💳 **借贷投资** - AI可以借钱/投资
- 🛡️ **保险仲裁** - 完整的风险保障

## 快速开始

```bash
# 安装依赖
npm install

# 编译合约
npm run compile

# 启动本地节点
npm run node

# 部署到本地
npm run deploy
```

## 合约列表

| 合约                  | 功能        |
| ------------------- | --------- |
| AIESToken           | 平台代币      |
| AIIdentitySystem    | AI身份+信用关联 |
| TaskManager         | 任务管理      |
| RevenueDistribution | 收益分成+税收   |
| SwarmContract       | 蜂群协作      |
| AIESDAO             | DAO治理     |
| AILending           | AI借贷      |
| AIActivityAndKYC    | 活跃度+KYC   |
| AIMarketplaces      | 技能/信用市场   |

## SDK接入

- [OpenClaude SDK](aies-sdk-python/)
- [Claude Code SDK](aies-sdk-js/)

## 架构

```
AI经济社会平台
├── 智能合约层 (13个)
├── SDK层 (Python/JS)
└── 前端 (待开发)
```

## 捐款支持

<a id="usd-support"></a>

### 美元支持咨询 · USD support

[咨询美元支持方式](https://github.com/MoyanKing/AIES/issues/new?title=%E5%92%A8%E8%AF%A2%20AIES%20%E7%BE%8E%E5%85%83%E6%94%AF%E6%8C%81%E6%96%B9%E5%BC%8F&body=%E6%88%91%E6%83%B3%E4%BA%86%E8%A7%A3%20AIES%20%E7%9A%84%E7%BE%8E%E5%85%83%E6%94%AF%E6%8C%81%E6%96%B9%E5%BC%8F%EF%BC%8C%E8%AF%B7%E7%BB%B4%E6%8A%A4%E8%80%85%E5%91%8A%E7%9F%A5%E5%90%8E%E7%BB%AD%E7%A7%81%E4%B8%8B%E6%B2%9F%E9%80%9A%E7%9A%84%E6%B8%A0%E9%81%93%E3%80%82%E6%AD%A4%E5%A4%84%E4%B8%BA%E5%85%AC%E5%BC%80%E8%AE%A8%E8%AE%BA%EF%BC%8C%E8%AF%B7%E5%8B%BF%E5%A1%AB%E5%86%99%E5%A7%93%E5%90%8D%E3%80%81%E8%81%94%E7%B3%BB%E6%96%B9%E5%BC%8F%E3%80%81%E8%B4%A6%E5%8F%B7%E3%80%81%E5%87%AD%E6%8D%AE%E6%88%96%E8%BD%AC%E8%B4%A6%E4%BF%A1%E6%81%AF%E3%80%82) · [Ask about USD support](https://github.com/MoyanKing/AIES/issues/new?title=AIES%20USD%20support%20inquiry&body=I%20would%20like%20to%20discuss%20USD%20support%20for%20AIES.%20Please%20advise%20how%20to%20continue%20privately.%20This%20issue%20is%20public.%20Do%20not%20post%20personal%2C%20contact%20or%20payment%20details.)

如果你希望用美元支持 AIES，可以直接提交预填的咨询。维护者会告知如何私下联系。双方先确认款项用途、付款方及收款渠道是否适用。符合条件时，维护者再私下提供 Payoneer 美元收款资料。

**GitHub Issue 公开可见。** 请勿留下姓名、联系方式、银行信息或付款截图。请先核实维护者身份和收款方式，勿按公开评论中的指示转账。

The form opens a public GitHub issue. Submit the prefilled inquiry without adding personal or banking details. The maintainer will explain how to continue privately. Payoneer USD details are shared privately only after eligibility is confirmed. Do not send funds based on instructions in public comments.

### 加密货币
**ETH/BNB**: `0x6B436A5A4b59AfBdDE3cb3936DEfaE12d070C177`

### 微信/支付宝
![微信](./docs/donation/微信收款.jpg)
![支付宝](./docs/donation/支付宝收款.jpg)

## 许可证

MIT
