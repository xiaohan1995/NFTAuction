package routers

import (
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/xiaohan1995/NFTAuction/service"
)

func InitRoutes(r *gin.Engine) {
	r.GET("/", func(c *gin.Context) {
		c.JSON(200, gin.H{
			"message": "pong",
		})
	})
	r.GET("/test", func(c *gin.Context) {
		c.HTML(200, "test.html", nil)
	})
	r.GET("/index", func(c *gin.Context) {
		c.HTML(200, "index.html", nil)
	})
	r.GET("/info", func(ctx *gin.Context) {
		ctx.HTML(200, "info.html", nil)
	})
	r.GET("/profile", func(ctx *gin.Context) {
		ctx.HTML(200, "profile.html", nil)
	})

	//获取用户的NFT
	r.POST("/getUserNFT", func(ctx *gin.Context) {
		var requestData map[string]string
		if err := ctx.ShouldBindJSON(&requestData); err != nil {
			ctx.JSON(400, gin.H{
				"message": "请求参数错误",
			})
			return
		}

		owner, exists := requestData["owner"]
		if !exists || owner == "" {
			ctx.JSON(400, gin.H{
				"message": "缺少owner参数",
			})
			return
		}

		nfts, err := service.GetNFTByOwner(owner)
		if err != nil {
			ctx.JSON(500, gin.H{
				"message": "获取NFT失败",
				"error":   err.Error(),
			})
			return
		}
		ctx.JSON(200, gin.H{
			"message": "获取NFT成功",
			"data":    nfts,
		})

	})

	//获取用户的拍卖
	r.POST("/getUserAuctions", func(ctx *gin.Context) {
		var requestData map[string]string
		if err := ctx.ShouldBindJSON(&requestData); err != nil {
			ctx.JSON(400, gin.H{
				"message": "请求参数错误",
			})
			return
		}
		owner, exists := requestData["owner"]
		if !exists || owner == "" {
			ctx.JSON(400, gin.H{
				"message": "缺少owner参数",
			})
			return
		}
		auctions, err := service.GetAuctionByOwner(owner)
		if err != nil {
			ctx.JSON(500, gin.H{
				"message": "获取拍卖失败",
				"error":   err.Error(),
			})
			return
		}
		ctx.JSON(200, gin.H{
			"message": "获取拍卖成功",
			"data":    auctions,
		})
	})

	//拍卖详情页面
	r.GET("/info/:id", func(ctx *gin.Context) {
		id := ctx.Param("id")
		ctx.HTML(200, "info.html", gin.H{"id": id})
	})
	//获取拍卖详情
	r.POST("/getAuctionInfo", func(ctx *gin.Context) {
		var requestData map[string]string
		if err := ctx.ShouldBindJSON(&requestData); err != nil {
			ctx.JSON(400, gin.H{
				"message": "请求参数错误",
			})
			return
		}
		id := requestData["id"]

		idInt, err := strconv.Atoi(id)
		auction, err := service.GetAuctionById(uint(idInt))
		if err != nil {
			ctx.JSON(500, gin.H{
				"message": "获取拍卖详情失败",
				"error":   err.Error(),
			})
			return
		}
		ctx.JSON(200, gin.H{
			"message": "获取拍卖详情成功",
			"data":    auction,
		})
	})

}
