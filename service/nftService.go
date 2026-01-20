package service

import (
	"log"

	"github.com/xiaohan1995/NFTAuction/models"
)

func CreateNFT(nft *models.NFT) {
	DB := models.DB
	if err := DB.Create(nft).Error; err != nil {
		log.Printf("Failed to create NFT: %v", err)
	} else {
		log.Printf("Successfully created NFT: %+v", nft)
	}
}

func GetNFTByOwner(owner string) ([]models.NFT, error) {
	var nfts []models.NFT
	DB := models.DB
	if err := DB.Where("owner = ?", owner).Find(&nfts).Error; err != nil {
		return nil, err
	}
	return nfts, nil
}
