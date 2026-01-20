package models

import (
	"log"

	"github.com/xiaohan1995/NFTAuction/config"
	"gorm.io/driver/mysql"
	"gorm.io/gorm"
)

type Auction struct {
	gorm.Model
	ID            uint   `gorm:"primaryKey;autoIncrement"`
	NFTTokenID    string `gorm:"type:varchar(255);not null"`
	NFTContract   string `gorm:"type:varchar(255);not null"`
	Owner         string `gorm:"type:varchar(255);not null"`
	HighestBid    string `gorm:"type:varchar(255);not null"`
	HighestBidder string `gorm:"type:varchar(255);not null"`
	CurrentBid    string `gorm:"type:varchar(255);not null"`
	IsActive      bool   `gorm:"type:boolean;not null"`
	EndTime       int64  `gorm:"type:bigint;not null"`
}
type Bid struct {
	gorm.Model
	ID          uint   `gorm:"primaryKey;autoIncrement"`
	AuctionID   uint   `gorm:"type:bigint;not null"`
	Bidder      string `gorm:"type:varchar(255);not null"`
	BidAmount   string `gorm:"type:varchar(255);not null"`
	BlockNumber uint64 `gorm:"type:bigint;not null"`
	TxHash      string `gorm:"type:varchar(255);not null"`
	IsFinal     bool   `gorm:"type:boolean;not null"`
}

type NFT struct {
	gorm.Model
	ID          uint   `gorm:"primaryKey;autoIncrement"`
	TokenID     string `gorm:"type:varchar(255);not null"`
	Contract    string `gorm:"type:varchar(255);not null"`
	Owner       string `gorm:"type:varchar(255);not null"`
	MetadataURI string `gorm:"type:varchar(255);not null"`
	Description string `gorm:"type:text;not null"`
}

type User struct {
	gorm.Model
	ID       uint   `gorm:"primaryKey;autoIncrement"`
	Address  string `gorm:"type:varchar(255);not null"`
	Username string `gorm:"type:varchar(255);not null"`
}

var DB *gorm.DB

func InitDB() {
	//获取配置信息
	config := config.LoadConfig()
	dsn := config.DBUser + ":" + config.DBPassword + "@tcp(" + config.DBHost + ":" + config.DBPort + ")/" + config.DBName + "?charset=utf8mb4&parseTime=True&loc=Local"
	var err error
	DB, err = gorm.Open(mysql.Open(dsn), &gorm.Config{})
	if err != nil {
		log.Println("数据库连接失败:", err)
	}
	//创建数据库
	err = DB.AutoMigrate(&Auction{}, &Bid{}, &NFT{}, &User{})
	log.Println("数据库创建成功")
}
