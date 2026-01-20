package main

import (
	"log"

	"github.com/gin-gonic/gin"
	"github.com/xiaohan1995/NFTAuction/config"
	"github.com/xiaohan1995/NFTAuction/handlers"
	"github.com/xiaohan1995/NFTAuction/models"
	"github.com/xiaohan1995/NFTAuction/routers"
	"github.com/xiaohan1995/NFTAuction/service"
)

func main() {
	gin.SetMode(gin.ReleaseMode)
	//加载配置
	config := config.LoadConfig()

	//初始化gin
	r := gin.Default()
	//设置静态资源和模版路径
	r.Static("/statics", "./statics")
	r.LoadHTMLGlob("templates/*")

	//初始化数据库
	models.InitDB()

	// 链接ETH客户端
	client, err := service.NewEthClient(config.WSSRPCURL)
	if err != nil {
		log.Fatal(err)
	}
	defer service.CloseEthClient(client)

	//创建事件中心
	eventCenter := service.NewEventCenter(client)

	// 注册合约ABI
	nftContractAddr := "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512"     // 替换为实际的NFT合约地址
	auctionContractAddr := "0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9" //拍卖合约地址
	err = eventCenter.RegisterContractABI(nftContractAddr, service.NFTH_ABIJSON)
	if err != nil {
		log.Printf("Failed to register NFT contract ABI: %v", err)
	}
	err = eventCenter.RegisterContractABI(auctionContractAddr, service.NFTAuction_ABIJSON)
	if err != nil {
		log.Printf("Failed to register NFT contract ABI: %v", err)
	}

	// 注册事件处理器
	eventCenter.RegisterHandler(service.EventCreateAuction, handlers.NewCreateAuctionHandler())
	eventCenter.RegisterHandler(service.EventBid, handlers.NewBidHandler())
	eventCenter.RegisterHandler(service.EventEndAuction, handlers.NewEndAuctionHandler())
	// 注册新的Mint事件处理器
	eventCenter.RegisterHandler(service.EventMint, handlers.NewMintHandler())

	// 开始处理事件
	eventCenter.StartProcessing()

	// auctionContractAddr := "YOUR_AUCTION_CONTRACT_ADDRESS"

	// eventSignatures := []string{
	// 	"CreateAuction(uint256,address,uint256,uint256,uint256)",
	// 	"Bid(uint256,address,uint256)",
	// 	"EndAuction(uint256,address,address,uint256)",
	// }

	// err = eventCenter.WatchContractEvents(auctionContractAddr, eventSignatures)
	// if err != nil {
	// 	log.Printf("Failed to watch auction contract events: %v", err)
	// }

	// 新增：监听NFT合约的铸造事件
	mintEventSignatures := []string{
		"Mint(address,uint256,string)", // 根据你的NFT合约ABI调整此签名
	}
	err = eventCenter.WatchContractEvents(nftContractAddr, mintEventSignatures)
	if err != nil {
		log.Printf("Failed to watch NFT mint events: %v", err)
	}

	// 监听创建Auction事件
	auctionEventSignatures := []string{
		"AuctionCreated(uint256,address,address,uint256,uint256,uint256,uint256)",
		"BidPlaced(uint256,address,uint256,uint256)",
		"AuctionEnded(uint256,address,uint256,uint256)",
	}
	err = eventCenter.WatchContractEvents(auctionContractAddr, auctionEventSignatures)
	if err != nil {
		log.Printf("Failed to watch AuctionCreated events: %v", err)
	}

	routers.InitRoutes(r)
	r.Run(":8081")
	select {}
}
