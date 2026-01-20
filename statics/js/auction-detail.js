// /Users/xiaohan/Downloads/work/web3/go-ethereum/NFTAuction/statics/js/auction-detail.js
document.addEventListener('DOMContentLoaded', function() {
    // 初始化钱包连接按钮
    const walletBtn = document.getElementById('walletBtn');
    
    // 更新钱包按钮状态的函数
    function updateWalletButton(account) {
        if (walletBtn) {
            if (account) {
                walletBtn.textContent = `${account.substring(0, 6)}...${account.substring(account.length-4)}`;
                walletBtn.disabled = true;
                
                // 启用出价功能
                enableBidding();
            } else {
                walletBtn.textContent = '连接钱包';
                walletBtn.disabled = false;
            }
        }
    }
    
    // 初始检查连接状态
    if (window.eth && window.eth.account) {
        updateWalletButton(window.eth.account);
    }
    
    // 监听钱包连接状态变化事件
    window.addEventListener('walletConnectionUpdated', function(e) {
        updateWalletButton(e.detail.account);
    });
    
    // 连接钱包功能
    if(walletBtn) {
        walletBtn.addEventListener('click', async function() {
            try {
                await window.eth.init();
                const account = window.eth.account;
                updateWalletButton(account);
            } catch (error) {
                console.error('连接钱包失败:', error);
                alert('连接钱包失败，请确保已安装MetaMask');
            }
        });
    }
    
    // 启用出价功能
    function enableBidding() {
        const placeBidBtn = document.getElementById('placeBidBtn');
        const buyNowBtn = document.getElementById('buyNowBtn');
        
        if (placeBidBtn) {
            placeBidBtn.addEventListener('click', submitBid);
        }
        
        if (buyNowBtn) {
            buyNowBtn.addEventListener('click', buyNow);
        }
    }
    
    // 提交出价
    async function submitBid() {
        const bidAmountInput = document.getElementById('bidAmount');
        const currentBidElement = document.getElementById('currentBid');
        const auctionId = document.getElementById('nftId');
        
        if (!bidAmountInput || !currentBidElement) {
            console.error('无法找到出价输入或当前出价元素');
            return;
        }
        
        const bidAmount = parseFloat(bidAmountInput.value);
        const currentBidText = currentBidElement.textContent;
        const currentBid = parseFloat(currentBidText.replace(' ETH', '')); // 移除" ETH"后解析
        
        if (isNaN(bidAmount) || bidAmount <= 0) {
            alert('请输入有效的出价金额');
            return;
        }
        
        if (bidAmount <= currentBid) {
            alert(`出价必须高于当前出价 ${currentBid} ETH`);
            return;
        }
        
        // 在实际应用中，这里会调用智能合约进行出价
        // alert(`您已出价 ${bidAmount} ETH`);
        const auctionContractAddressForAuction = "0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9"; // 拍卖合约地址
        const NFTA_ABIJSON = [
            {
                "type": "function",
                "name": "bidNFT",
                "inputs": [
                    {
                        "name": "_auctionId",
                        "type": "uint256",
                        "internalType": "uint256"
                    },
                    {
                        "name": "_amount",
                        "type": "uint256",
                        "internalType": "uint256"
                    },
                    {
                        "name": "_tokenAddress",
                        "type": "address",
                        "internalType": "address"
                    }
                ],
                "outputs": [],
                "stateMutability": "payable"
            }
        ]
        //加载合约
        window.eth.loadContract(auctionContractAddressForAuction, NFTA_ABIJSON);
        console.log('拍卖合约已加载');
        // 获取当前gas价格和估算gas限制
        let gasPrice;
        try {
            const provider = new ethers.providers.Web3Provider(window.ethereum);
            gasPrice = await provider.getGasPrice();
            // 增加gas价格以确保交易能被快速处理
            gasPrice = gasPrice.mul(120).div(100); // 增加20%
        } catch (e) {
            // 如果无法获取gas价格，使用默认值
            gasPrice = ethers.utils.parseUnits('20', 'gwei');
        }

        const options = {
            gasLimit: ethers.BigNumber.from(500000), // 设置合理的gas限制
            gasPrice: gasPrice,
            value: ethers.utils.parseEther(bidAmount.toString())
        };
        const functionName = "bidNFT";
        //0 地址
        const tokenAddress = "0x0000000000000000000000000000000000000000";
        try{ 
            // 将bidAmount转换为BigNumber
            const bidAmountBN = ethers.BigNumber.from(String(Math.floor(bidAmount * 1e18)));
            const auctionIdValue = document.getElementById('nftId').value;
            const auctionIdBN = ethers.BigNumber.from(auctionIdValue);
            const result = await window.eth.callContractFunction(
                auctionContractAddressForAuction, 
                functionName, 
                auctionIdBN, 
                bidAmountBN, 
                tokenAddress, 
                options
            );
            // 等待交易被确认
            const receipt = await result.wait();
            console.log('交易收据:', receipt);
            if(receipt.status === 1) {
                console.log('出价成功！');
            } else {
                console.error('出价失败，交易被回滚');
            }
        }catch(error) {
            console.error('出价失败:', error);
        }

        
        // 更新当前出价显示
        currentBidElement.textContent = `${bidAmount} ETH`;
        
        // 添加新的出价到历史记录
        addBidToHistory(window.eth.account, bidAmount);
        
        // 清空出价输入框
        bidAmountInput.value = '';
    }
    
    // 立即购买
    function buyNow() {
        if (confirm('您确定要立即购买此NFT吗？')) {
            // 在实际应用中，这里会调用智能合约进行购买
            alert('购买请求已发送！');
        }
    }
    
    // 添加出价到历史记录
    function addBidToHistory(bidderAddress, amount) {
        const historyList = document.getElementById('bidHistory');
        
        if (!historyList) {
            console.error('无法找到出价历史列表');
            return;
        }
        
        // 创建新的历史记录项
        const historyItem = document.createElement('div');
        historyItem.className = 'history-item';
        
        const now = new Date();
        const timeString = now.toLocaleString('zh-CN');
        
        historyItem.innerHTML = `
            <div class="bidder-info">
                <span class="bidder-address">${bidderAddress.substring(0, 6)}...${bidderAddress.substring(bidderAddress.length-4)}</span>
                <span class="bid-time">${timeString}</span>
            </div>
            <div class="bid-amount">${amount} ETH</div>
        `;
        
        // 将新出价添加到列表顶部
        historyList.insertBefore(historyItem, historyList.firstChild);
    }
    
    // 倒计时功能
    function startCountdown() {
        const daysSpan = document.getElementById('days');
        const hoursSpan = document.getElementById('hours');
        const minutesSpan = document.getElementById('minutes');
        const secondsSpan = document.getElementById('seconds');
        
        if (!daysSpan || !hoursSpan || !minutesSpan || !secondsSpan) {
            return;
        }
        
        let days = parseInt(daysSpan.textContent);
        let hours = parseInt(hoursSpan.textContent);
        let minutes = parseInt(minutesSpan.textContent);
        let seconds = parseInt(secondsSpan.textContent);
        
        const countdownInterval = setInterval(function() {
            seconds--;
            
            if (seconds < 0) {
                seconds = 59;
                minutes--;
                
                if (minutes < 0) {
                    minutes = 59;
                    hours--;
                    
                    if (hours < 0) {
                        hours = 23;
                        days--;
                        
                        if (days < 0) {
                            clearInterval(countdownInterval);
                            // 拍卖结束
                            document.getElementById('auctionTimer').innerHTML = '<span>拍卖已结束</span>';
                            return;
                        }
                    }
                }
            }
            
            // 更新显示
            daysSpan.textContent = days.toString().padStart(2, '0');
            hoursSpan.textContent = hours.toString().padStart(2, '0');
            minutesSpan.textContent = minutes.toString().padStart(2, '0');
            secondsSpan.textContent = seconds.toString().padStart(2, '0');
        }, 1000);
    }
    
    // 页面加载完成后启动倒计时
    startCountdown();
    
    // 如果已连接钱包，则启用出价功能
    if (window.eth && window.eth.account) {
        enableBidding();
    }
});