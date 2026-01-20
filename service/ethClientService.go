package service

import (
	"context"
	"log"
	"math/big"
	"strings"
	"time"

	"github.com/ethereum/go-ethereum"
	"github.com/ethereum/go-ethereum/accounts/abi"
	"github.com/ethereum/go-ethereum/common"
	"github.com/ethereum/go-ethereum/core/types"
	"github.com/ethereum/go-ethereum/crypto"
	"github.com/ethereum/go-ethereum/ethclient"
)

const NFTH_ABIJSON = `[
	{
                    "inputs": [
                        {
                            "internalType": "address",
                            "name": "minter",
                            "type": "address",
                            "indexed": true
                        },
                        {
                            "internalType": "uint256",
                            "name": "tokenId",
                            "type": "uint256",
                            "indexed": true
                        },
                        {
                            "internalType": "string",
                            "name": "uri",
                            "type": "string",
                            "indexed": false
                        }
                    ],
                    "type": "event",
                    "name": "Mint",
                    "anonymous": false
                }
]`
const NFTAuction_ABIJSON = `[
{
                    "inputs": [
                        {
                            "internalType": "uint256",
                            "name": "auctionId",
                            "type": "uint256",
                            "indexed": true
                        },
                        {
                            "internalType": "address",
                            "name": "seller",
                            "type": "address",
                            "indexed": true
                        },
                        {
                            "internalType": "address",
                            "name": "nftContract",
                            "type": "address",
                            "indexed": true
                        },
                        {
                            "internalType": "uint256",
                            "name": "tokenId",
                            "type": "uint256",
                            "indexed": false
                        },
                        {
                            "internalType": "uint256",
                            "name": "start_price",
                            "type": "uint256",
                            "indexed": false
                        },
                        {
                            "internalType": "uint256",
                            "name": "end_time",
                            "type": "uint256",
                            "indexed": false
                        },
                        {
                            "internalType": "uint256",
                            "name": "create_time",
                            "type": "uint256",
                            "indexed": false
                        }
                    ],
                    "type": "event",
                    "name": "AuctionCreated",
                    "anonymous": false
                },
				{
                    "inputs": [
                        {
                            "internalType": "uint256",
                            "name": "auctionId",
                            "type": "uint256",
                            "indexed": true
                        },
                        {
                            "internalType": "address",
                            "name": "bidder",
                            "type": "address",
                            "indexed": true
                        },
                        {
                            "internalType": "uint256",
                            "name": "amount",
                            "type": "uint256",
                            "indexed": false
                        },
                        {
                            "internalType": "uint256",
                            "name": "create_time",
                            "type": "uint256",
                            "indexed": false
                        }
                    ],
                    "type": "event",
                    "name": "BidPlaced",
                    "anonymous": false
                },
				{
                    "inputs": [
                        {
                            "internalType": "uint256",
                            "name": "auctionId",
                            "type": "uint256",
                            "indexed": true
                        },
                        {
                            "internalType": "address",
                            "name": "winner",
                            "type": "address",
                            "indexed": true
                        },
                        {
                            "internalType": "uint256",
                            "name": "amount",
                            "type": "uint256",
                            "indexed": false
                        },
                        {
                            "internalType": "uint256",
                            "name": "create_time",
                            "type": "uint256",
                            "indexed": false
                        }
                    ],
                    "type": "event",
                    "name": "AuctionEnded",
                    "anonymous": false
                }
]`

// 事件类型常量
const (
	EventMint          = "Mint"
	EventCreateAuction = "AuctionCreated"
	EventBid           = "BidPlaced"
	EventEndAuction    = "AuctionEnded"
)

// 合约事件结构体
type ContractEvent struct {
	Type            string
	ContractAddress string
	Data            map[string]interface{}
	BlockNumber     int64
	TxHash          string
}

// 事件处理接口
type EventHandler interface {
	HandleEvent(event ContractEvent) error
}

// 事件中心
type EventCenter struct {
	client       *ethclient.Client
	eventCh      chan ContractEvent
	handlers     map[string]EventHandler
	subscribed   map[string]bool
	contractABIs map[string]abi.ABI // 存储每个合约的ABI
}

// 创建事件中心
func NewEventCenter(client *ethclient.Client) *EventCenter {
	return &EventCenter{
		client:       client,
		eventCh:      make(chan ContractEvent),
		handlers:     make(map[string]EventHandler),
		subscribed:   make(map[string]bool),
		contractABIs: make(map[string]abi.ABI),
	}
}

// 注册合约ABI
func (ec *EventCenter) RegisterContractABI(contractAddr string, abiJSON string) error {
	parsedABI, err := abi.JSON(strings.NewReader(abiJSON))
	if err != nil {
		log.Printf("Error parsing ABI for contract %s: %v", contractAddr, err)
		return err
	}
	ec.contractABIs[strings.ToLower(contractAddr)] = parsedABI
	return nil
}

// 注册事件处理器
func (ec *EventCenter) RegisterHandler(eventType string, handler EventHandler) {
	ec.handlers[eventType] = handler
}

// 监听合约事件
func (ec *EventCenter) WatchContractEvents(contractAddr string, eventSignatures []string) error {
	if ec.subscribed[contractAddr] {
		log.Printf("合约 %s 已经被订阅", contractAddr)
		return nil
	}

	log.Printf("开始监听 contract %s for events...", contractAddr)

	contractAddress := common.HexToAddress(contractAddr)

	// 准备话题过滤器
	var topics [][]common.Hash
	if len(eventSignatures) > 0 {
		var eventTopics []common.Hash
		for _, sig := range eventSignatures {
			eventTopic := crypto.Keccak256Hash([]byte(sig))
			eventTopics = append(eventTopics, eventTopic)
			log.Printf("添加事件签名: %s, 哈希: %s", sig, eventTopic.Hex())
		}
		topics = [][]common.Hash{eventTopics}
	}

	query := ethereum.FilterQuery{
		Addresses: []common.Address{contractAddress},
		Topics:    topics,
	}

	logs := make(chan types.Log, 10)
	sub, err := ec.client.SubscribeFilterLogs(context.Background(), query, logs)
	if err != nil {
		return err
	}

	ec.subscribed[contractAddr] = true
	log.Printf("成功订阅合约 %s 的事件", contractAddr)
	go func() {
		defer sub.Unsubscribe()
		for {
			select {
			case err := <-sub.Err():
				if err != nil {
					log.Printf("Subscription error for contract %s: %v", contractAddr, err)
					// 尝试重新订阅
					time.Sleep(5 * time.Second) // 等待5秒后重试
					newErr := ec.WatchContractEvents(contractAddr, eventSignatures)
					if newErr != nil {
						log.Printf("Failed to re-subscribe to contract %s: %v", contractAddr, newErr)
					}
				} else {
					log.Printf("Subscription disconnected for contract %s, attempting to reconnect...", contractAddr)
					// 即使错误为空，也尝试重新连接
					time.Sleep(5 * time.Second)
					newErr := ec.WatchContractEvents(contractAddr, eventSignatures)
					if newErr != nil {
						log.Printf("Failed to re-subscribe to contract %s: %v", contractAddr, newErr)
					}
				}
				return
			case vLog := <-logs:
				log.Printf("接收到日志事件 - 区块号: %d, 交易哈希: %s, 地址: %s",
					vLog.BlockNumber, vLog.TxHash.Hex(), vLog.Address.Hex())
				log.Printf("日志Topics数量: %d, Data长度: %d", len(vLog.Topics), len(vLog.Data))

				event := ec.parseLog(vLog)
				if event != nil {
					select {
					case ec.eventCh <- *event:
					default:
						// 如果通道满了，则丢弃事件并记录警告
						log.Printf("Event channel is full, dropping event for contract %s", contractAddr)
					}
				}
			}
		}
	}()

	return nil
}

// 解析日志事件
func (ec *EventCenter) parseLog(vLog types.Log) *ContractEvent {
	if len(vLog.Topics) == 0 {
		return nil
	}
	log.Printf("开始解析日志")
	// 根据第一个话题确定事件类型
	eventSig := vLog.Topics[0]

	// 创建ContractEvent结构
	event := &ContractEvent{
		ContractAddress: vLog.Address.Hex(),
		TxHash:          vLog.TxHash.Hex(),
		BlockNumber:     int64(vLog.BlockNumber),
		Data: map[string]interface{}{
			"topics":    vLog.Topics,
			"data":      vLog.Data,
			"blockHash": vLog.BlockHash.Hex(),
			"index":     vLog.Index,
			"removed":   vLog.Removed,
		},
	}

	// 获取合约ABI
	contractAddr := strings.ToLower(vLog.Address.Hex())
	contractABI, exists := ec.contractABIs[contractAddr]
	if !exists {
		// 如果没有找到特定合约的ABI，尝试使用默认ABI
		// 这里我们可以尝试使用NFTH_ABIJSON
		parsedABI, err := abi.JSON(strings.NewReader(NFTH_ABIJSON))
		if err == nil {
			contractABI = parsedABI
			exists = true
		}
	}

	eventName := ""
	var eventDef abi.Event

	if exists {
		// 遍历ABI中的事件，查找匹配的事件签名
		for name, ev := range contractABI.Events {
			if ev.ID.Hex() == eventSig.Hex() {
				eventName = name
				eventDef = ev
				break
			}
		}
	}

	// 根据事件名称确定类型
	switch eventName {
	case "Mint":
		event.Type = EventMint
		// 使用ABI解析Mint事件
		if parsedData, err := eventDef.Inputs.UnpackValues(vLog.Data); err == nil {
			// 解析indexed字段
			var minter common.Address
			var tokenId *big.Int

			if len(vLog.Topics) >= 3 {
				minter = common.BytesToAddress(vLog.Topics[1].Bytes())
				tokenId = new(big.Int).SetBytes(vLog.Topics[2].Bytes())
			}

			// 解析非indexed字段
			var uri string
			if len(parsedData) > 0 {
				if str, ok := parsedData[0].(string); ok {
					uri = str
				}
			}

			event.Data["minter"] = minter.Hex()
			event.Data["tokenId"] = tokenId.String()
			event.Data["uri"] = uri
		}
	case "Transfer":
		event.Type = "Transfer"
	case "AuctionCreated":
		event.Type = EventCreateAuction
		// 使用ABI解析AuctionCreated事件
		if parsedData, err := eventDef.Inputs.UnpackValues(vLog.Data); err == nil {
			// 解析indexed字段
			var seller common.Address
			var nftContract common.Address
			var auctionId *big.Int
			if len(vLog.Topics) >= 4 {
				auctionId = new(big.Int).SetBytes(vLog.Topics[1].Bytes())
				seller = common.BytesToAddress(vLog.Topics[2].Bytes())
				nftContract = common.BytesToAddress(vLog.Topics[3].Bytes())
			}
			event.Data["seller"] = seller.Hex()
			event.Data["nftContract"] = nftContract.Hex()
			event.Data["auctionId"] = auctionId.String()
			// 解析非indexed字段
			var nftTokenId *big.Int
			if len(parsedData) > 0 {
				if bigInt, ok := parsedData[0].(*big.Int); ok {
					nftTokenId = bigInt
				}
			}
			event.Data["tokenId"] = nftTokenId.String()

			var start_price *big.Int
			if len(parsedData) > 1 {
				if bigInt, ok := parsedData[1].(*big.Int); ok {
					start_price = bigInt
				}
			}
			event.Data["start_price"] = start_price.String()

			var endTime *big.Int
			if len(parsedData) > 2 {
				if int64Val, ok := parsedData[2].(*big.Int); ok {
					endTime = int64Val
				}
			}
			event.Data["endTime"] = endTime.Int64()

		}
	case "BidPlaced":
		log.Println("成功匹配事件")
		event.Type = EventBid
		// 使用ABI解析bidPlaced事件
		if parsedData, err := eventDef.Inputs.UnpackValues(vLog.Data); err == nil {
			//解析indexed字段
			var auctionId *big.Int
			var bidder common.Address
			if len(vLog.Topics) >= 3 {
				auctionId = new(big.Int).SetBytes(vLog.Topics[1].Bytes())
				bidder = common.BytesToAddress(vLog.Topics[2].Bytes())
			}
			event.Data["auctionId"] = auctionId.String()
			event.Data["bidder"] = bidder.Hex()
			// 解析非indexed字段
			var amount *big.Int
			if len(parsedData) > 0 {
				if bigInt, ok := parsedData[0].(*big.Int); ok {
					amount = bigInt
				}
			}
			event.Data["amount"] = amount.String()

		}
	case "AuctionEnded":
		event.Type = EventEndAuction
		// 使用ABI解析AuctionEnded事件
		if parsedData, err := eventDef.Inputs.UnpackValues(vLog.Data); err == nil {
			var auctionId *big.Int
			var winner common.Address
			if len(vLog.Topics) >= 2 {
				auctionId = new(big.Int).SetBytes(vLog.Topics[1].Bytes())
				winner = common.BytesToAddress(vLog.Topics[2].Bytes())
			}
			event.Data["auctionId"] = auctionId.String()
			event.Data["winner"] = winner.Hex()
			// 解析非indexed字段
			var amount *big.Int
			if len(parsedData) > 0 {
				if bigInt, ok := parsedData[0].(*big.Int); ok {
					amount = bigInt
				}
			}
			event.Data["amount"] = amount.String()

		}
	default:
		event.Type = "Unknown"
		// 对于未知事件，仍然尝试解析一些常见的字段
		// 解析indexed字段
		if len(vLog.Topics) >= 3 {
			event.Data["topic1"] = vLog.Topics[1].Hex()
			event.Data["topic2"] = vLog.Topics[2].Hex()
		}
	}

	return event
}

// 开始处理事件
func (ec *EventCenter) StartProcessing() {
	go func() {
		for event := range ec.eventCh {
			if handler, exists := ec.handlers[event.Type]; exists {
				go func(e *ContractEvent) {
					if err := handler.HandleEvent(*e); err != nil {
						log.Printf("Error handling event %s: %v", e.Type, err)
					}
				}(&event)
			} else {
				log.Printf("No handler registered for event type: %s", event.Type)
			}
		}
	}()
}

func NewEthClient(rpcURL string) (*ethclient.Client, error) {
	client, err := ethclient.Dial(rpcURL)
	if err != nil {
		return nil, err
	}
	return client, nil
}

// 获取链ID
func GetChainID(client *ethclient.Client) (uint64, error) {
	chainID, err := client.ChainID(context.Background())
	if err != nil {
		return 0, err
	}
	return chainID.Uint64(), nil
}

// 根据区块号获取区块头（默认number = 0 为最新）
func GetHeaderByNumber(client *ethclient.Client, number int64) (*types.Header, error) {
	header, err := client.HeaderByNumber(context.Background(), nil)
	if err != nil {
		return nil, err
	}
	return header, nil
}

// 查询交易
func GetTransaction(client *ethclient.Client, txHash string) (*types.Transaction, bool, error) {
	tx, ispending, err := client.TransactionByHash(context.Background(), common.HexToHash(txHash))
	if err != nil {
		return nil, false, err
	}
	return tx, ispending, nil
}

// 查询ETH余额(单位为wei)
func GetETHBalance(client *ethclient.Client, address string) (string, error) {
	balance, err := client.BalanceAt(context.Background(), common.HexToAddress(address), nil)
	if err != nil {
		return "", err
	}
	return balance.String(), nil
}

/*****订阅部分start*****/

// TestSubscribeSupport 测试节点是否支持订阅功能
func TestSubscribeSupport(client *ethclient.Client) bool {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	// 尝试创建一个订阅，看是否会立即返回错误
	headerCh := make(chan *types.Header, 1)
	defer close(headerCh) // 确保channel被关闭

	sub, err := client.SubscribeNewHead(ctx, headerCh)

	if err != nil {
		log.Printf("Node does not support subscriptions: %v", err)
		return false
	}

	// 如果订阅成功创建，关闭订阅
	sub.Unsubscribe()

	// 尝试接收，但不阻塞
	select {
	case <-headerCh:
		// 如果能接收到数据，说明订阅工作正常
	default:
		// 没有数据，但至少订阅本身是支持的
	}

	log.Println("Node supports subscriptions")
	return true
}

// 订阅最新区块头 - 改进版本，使用测试结果决定使用哪种方式
func SubscribeNewHead(client *ethclient.Client, ch chan *types.Header) {
	// 首先测试是否支持订阅
	supportsSubscriptions := TestSubscribeSupport(client)

	if supportsSubscriptions {
		// 使用WebSocket订阅
		sub, err := client.SubscribeNewHead(context.Background(), ch)
		if err != nil {
			log.Printf("Unexpected error with subscription despite support test: %v", err)
			// 回退到轮询
			startPolling(client, ch)
			return
		}

		// WebSocket订阅成功
		go func() {
			defer sub.Unsubscribe()
			for {
				select {
				case header := <-ch:
					log.Println("NewHead via WS:", header.Number.Uint64())

				case err := <-sub.Err():
					log.Printf("Subscription error: %v", err)
					// 如果WebSocket订阅失败，启动轮询作为后备
					go startPolling(client, ch)
					return
				}
			}
		}()
	} else {
		// 使用轮询方式
		log.Println("Falling back to polling method for block monitoring")
		startPolling(client, ch)
	}
}

// startPolling 启动轮询机制
func startPolling(client *ethclient.Client, ch chan *types.Header) {
	go func() {
		ticker := time.NewTicker(5 * time.Second) // 每5秒轮询一次
		defer ticker.Stop()

		var lastBlockNum *big.Int

		for {
			select {
			case <-ticker.C:
				header, err := client.HeaderByNumber(context.Background(), nil)
				if err != nil {
					log.Printf("Error fetching header: %v", err)
					continue
				}

				// 检查是否是新区块
				if lastBlockNum == nil || header.Number.Cmp(lastBlockNum) > 0 {
					lastBlockNum = header.Number
					select {
					case ch <- header:
						log.Printf("NewHead via Polling: %v", header.Number.Uint64())
					default:
						// channel满了，跳过
						log.Println("Channel is full, skipping block notification")
					}
				}

			case <-context.Background().Done():
				return
			}
		}
	}()
}

/*****订阅部分end*****/

// 关闭ethclient连接
func CloseEthClient(client *ethclient.Client) {
	if client != nil {
		client.Close()
	}
}
