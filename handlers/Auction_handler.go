package handlers

import (
	"log"
	"strconv"

	"github.com/xiaohan1995/NFTAuction/models"
	"github.com/xiaohan1995/NFTAuction/service"
)

type CreateAuctionHandler struct{}

type BidHandler struct{}

type EndAuctionHandler struct{}

func (h *CreateAuctionHandler) HandleEvent(event service.ContractEvent) error {
	log.Printf("Handling CreateAuction event: %+v", event)
	//从event.Data中获取已经解析的数据
	auctionIdStr, ok := event.Data["auctionId"].(string)
	if !ok {
		log.Printf("Could not extract auctionId from event data: %+v", event)
		return nil
	}
	auctionId, err := strconv.ParseUint(auctionIdStr, 10, 32)
	if err != nil {
		log.Printf("Could not convert auctionId to uint: %v", err)
		return err
	}
	nftContract, ok := event.Data["nftContract"].(string)
	if !ok {
		log.Printf("Could not extract nftContract from event data: %+v", event)
		return nil
	}
	seller, ok := event.Data["seller"].(string)
	if !ok {
		log.Printf("Could not extract seller from event data: %+v", event)
		return nil
	}
	tokenid, ok := event.Data["tokenId"].(string)
	if !ok {
		log.Printf("Could not extract tokenId from event data: %+v", event)
		return nil
	}
	start_price, ok := event.Data["start_price"].(string)
	if !ok {
		log.Printf("Could not extract start_price from event data: %+v", event)
		return nil
	}
	end_time, ok := event.Data["endTime"].(int64)
	if !ok {
		log.Printf("Could not extract end_time from event data: %+v", event)
		return nil
	}
	//创建拍卖记录
	auction := models.Auction{
		ID:            uint(auctionId),
		NFTContract:   nftContract,
		Owner:         seller,
		NFTTokenID:    tokenid,
		CurrentBid:    "0",
		HighestBid:    start_price,
		HighestBidder: seller,
		IsActive:      true,
		EndTime:       end_time,
	}
	log.Println("auction:", auction)

	//保存到数据库
	result := models.DB.Create(&auction)
	if result.Error != nil {
		log.Printf("Failed to save auction to database: %v", result.Error)
		return result.Error
	}

	log.Printf("Successfully saved auction to database: %+v", auction)
	return nil
}

func (h *BidHandler) HandleEvent(event service.ContractEvent) error {
	log.Printf("Handling Bid event: %+v", event)
	//从event.Dat中获取已经解析的数据
	auctionIdStr, ok := event.Data["auctionId"].(string)
	if !ok {
		log.Printf("Could not extract auctionId from event data: %+v", event)
		return nil
	}
	auctionId, err := strconv.ParseUint(auctionIdStr, 10, 32)
	if err != nil {
		log.Printf("Could not convert auctionId to uint: %v", err)
		return err
	}
	bidder, ok := event.Data["bidder"].(string)
	if !ok {
		log.Printf("Could not extract bidder from event data: %+v", event)
		return nil
	}
	amount, ok := event.Data["amount"].(string)
	if !ok {
		log.Printf("Could not extract bidAmount from event data: %+v", event)
		return nil
	}
	//创建出价记录
	bid := models.Bid{
		AuctionID:   uint(auctionId),
		Bidder:      bidder,
		BidAmount:   amount,
		IsFinal:     false,
		BlockNumber: uint64(event.BlockNumber),
		TxHash:      event.TxHash,
	}
	log.Println("bid:", bid)
	result := models.DB.Create(&bid)
	if result.Error != nil {
		log.Printf("Failed to save bid to database: %v", result.Error)
		return result.Error
	}
	//更新拍卖数据
	result2 := models.DB.Model(&models.Auction{}).Where("id = ?", uint(auctionId)).Update("highest_bid", amount).Update("highest_bidder", bidder)
	if result2.Error != nil {
		log.Printf("Failed to update auction record: %v", result2.Error)
		return result2.Error
	}
	log.Printf("Successfully saved bid to database: %+v", bid)

	return nil
}

func (h *EndAuctionHandler) HandleEvent(event service.ContractEvent) error {
	log.Printf("Handling EndAuction event: %+v", event)
	//从event.Data中获取已经解析的数据
	auctionIdStr, ok := event.Data["auctionId"].(string)
	if !ok {
		log.Printf("Could not extract auctionId from event data: %+v", event)
		return nil
	}
	auctionId, err := strconv.ParseUint(auctionIdStr, 10, 32)
	if err != nil {
		log.Printf("Could not convert auctionId to uint: %v", err)
		return err
	}
	// winner, ok := event.Data["winner"].(string)
	// if !ok {
	// 	log.Printf("Could not extract winner from event data: %+v", event)
	// 	return nil
	// }
	// amount, ok := event.Data["amount"].(string)
	// if !ok {
	// 	log.Printf("Could not extract amount from event data: %+v", event)
	// 	return nil
	// }
	//更新拍卖记录
	result := models.DB.Model(&models.Auction{}).Where("id = ?", uint(auctionId)).Update("is_active", false)
	if result.Error != nil {
		log.Printf("Failed to update auction record: %v", result.Error)
		return result.Error
	}
	log.Printf("Successfully updated auction record: %+v", result)

	return nil
}

// 创建拍卖事件处理器
func NewCreateAuctionHandler() *CreateAuctionHandler {
	return &CreateAuctionHandler{}
}

// 创建出价事件处理器
func NewBidHandler() *BidHandler {
	return &BidHandler{}
}

// 结束拍卖事件处理器
func NewEndAuctionHandler() *EndAuctionHandler {
	return &EndAuctionHandler{}
}
