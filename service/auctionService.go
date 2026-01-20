package service

import (
	"github.com/xiaohan1995/NFTAuction/models"
)

// 获取所有拍卖列表
func GetAllAuction() ([]models.Auction, error) {
	var auctions []models.Auction
	DB := models.DB
	err := DB.Find(&auctions).Error
	return auctions, err
}

// 获取用户的拍卖列表
func GetAuctionByOwner(owner string) ([]models.Auction, error) {
	var auctions []models.Auction
	DB := models.DB
	err := DB.Where("owner = ?", owner).Find(&auctions).Error
	return auctions, err
}

// 获取拍卖详情
func GetAuctionById(id uint) (models.Auction, error) {
	var auction models.Auction
	DB := models.DB
	err := DB.Where("id = ?", id).First(&auction).Error
	return auction, err
}
