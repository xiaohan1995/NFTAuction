package config

import (
	"os"
)

type Config struct {
	// Database configuration
	DBHost     string
	DBPort     string
	DBUser     string
	DBPassword string
	DBName     string
	// Ethereum configuration
	EthRPCURL  string
	WSSRPCURL  string
	EthKey     string
	EthChainID string
}

func LoadConfig() *Config {
	return &Config{
		// Database
		DBHost:     "127.0.0.1",
		DBPort:     "3306",
		DBUser:     "root",
		DBName:     "nft_auction",
		DBPassword: getEnv("DB_PASSWORD", "password"),
		//EthClient
		EthRPCURL: getEnv("TEST_RPC_URL", "http://localhost:8545"),
		//WSSRPCURL:  getEnv("TEST_WSS_RPC_URL", "ws://localhost:8545"),
		WSSRPCURL:  "ws://127.0.0.1:8545",
		EthKey:     getEnv("ETH_KEY", ""),
		EthChainID: getEnv("ETH_CHAIN_ID", "31337"),
	}
}

func getEnv(key, fallback string) string {
	if value, ok := os.LookupEnv(key); ok {
		return value
	}
	return fallback
}
