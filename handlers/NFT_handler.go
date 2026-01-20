package handlers

import (
	"log"

	"github.com/ethereum/go-ethereum/accounts/abi"
	"github.com/xiaohan1995/NFTAuction/models"
	"github.com/xiaohan1995/NFTAuction/service"
)

type CreateNFTHandler struct{}

func (h *CreateNFTHandler) HandleEvent(event service.ContractEvent) error {
	log.Printf("Handling CreateNFT event: %+v", event)
	// 在这里添加处理 CreateNFT 事件的逻辑
	return nil
}

// NFT铸造事件处理器
type MintHandler struct {
	nftABI abi.ABI
}

// 创建新的MintHandler实例
func NewMintHandler() *MintHandler {
	// 这里可以预定义NFT ABI，或者在初始化时加载
	return &MintHandler{}
}

func (h *MintHandler) HandleEvent(event service.ContractEvent) error {
	log.Printf("Handling Mint event: %+v", event)

	// 从event.Data中获取已解析的数据
	minter, ok := event.Data["minter"].(string)
	if !ok {
		log.Printf("Could not extract minter from event data: %+v", event)
		return nil
	}

	tokenId, ok := event.Data["tokenId"].(string)
	if !ok {
		log.Printf("Could not extract tokenId from event data: %+v", event)
		return nil
	}

	uri, ok := event.Data["uri"].(string)
	if !ok {
		log.Printf("Could not extract uri from event data: %+v", event)
		return nil
	}

	// 创建NFT记录
	nft := models.NFT{
		TokenID:     tokenId,
		Contract:    event.ContractAddress,
		Owner:       minter,
		MetadataURI: uri,
		Description: "NFT minted from blockchain event",
	}

	// 保存到数据库
	result := models.DB.Create(&nft)
	if result.Error != nil {
		log.Printf("Failed to save NFT to database: %v", result.Error)
		return result.Error
	}

	log.Printf("Successfully saved NFT to database: %+v", nft)
	return nil
}
