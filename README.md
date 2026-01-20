# NFT拍卖系统 (NFT Auction System)

一个基于以太坊区块链的NFT拍卖平台，允许用户创建和参与NFT拍卖活动。

## 说明
- 前端用ether.js连接Meta mask钱包
- 区块链服务器用的本地anvil服务（后续可以再部署到sepolia上做测试）
- web框架用的gin，后台使用go语言
- 后台订阅区块链用的go-ethereum
- 前台很多功能未完善，本项目只对主要功能进行了测试，只为了走通从Meta mask钱包授权发起交易，后台用go-ethereum订阅消息并处理event，解析log，把数据存到mysql这个流程。

## 功能特性

- NFT展示与管理
- 拍卖功能（创建拍卖、出价、结束拍卖）
- 用户钱包集成
- 个人资料页面
- 实时拍卖状态更新

## 技术栈

- **后端**: Go语言
- **前端**: HTML, JavaScript, CSS
- **区块链**: Ethereum
- **Web框架**: Gin 
- **数据库**: MySQL

## 项目结构
NFTAuction/ 
├── config/ # 配置文件 
│ └── config.go 
├── handlers/ # HTTP请求处理 
│ ├── Auction_handler.go 
│ └── NFT_handler.go 
├── models/ # 数据模型 
│ └── db.go 
├── routers/ # 路由定义 
│ └── router.go 
├── service/ # 业务逻辑 
│ ├── auctionService.go 
│ ├── ethClientService.go 
│ └── nftService.go 
├── statics/ # 静态资源 
│ ├── css/ 
│ │ └── nft-auction.css 
│ ├── js/ 
│ │ ├── ajax.js 
│ │ ├── auction-detail.js 
│ │ ├── eth.js 
│ │ ├── nft-auction.js
│ │ └── profile.js 
│ └── json/ 
│ ├── NFTAuction.json 
│ └── NFThan.json 
├── templates/ # HTML模板 
│ ├── index.html 
│ ├── info.html 
│ ├── profile.html 
│ └── test.html 
├── main.go # 主程序入口 
├── package.json # 前端依赖 
├── package-lock.json # 前端依赖锁定 
└── .gitignore # Git忽略文件配置

