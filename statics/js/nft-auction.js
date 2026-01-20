// /Users/xiaohan/Downloads/work/web3/go-ethereum/NFTAuction/statics/js/nft-auction.js
document.addEventListener('DOMContentLoaded', function() {
    // 初始化钱包连接按钮
    const walletBtn = document.getElementById('walletBtn');
    const auctionGrid = document.getElementById('auctionGrid');
    
    // 更新钱包按钮状态的函数
    function updateWalletButton(account) {
        if (walletBtn) {
            if (account) {
                walletBtn.textContent = `${account.substring(0, 6)}...${account.substring(account.length-4)}`;
                walletBtn.disabled = true;
                
                // 加载统计数据和拍卖列表
                loadStats();
                loadAuctions();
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
    if (walletBtn) {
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
    
    // 加载统计数据
    function loadStats() {
        // 这些数据通常来自后端API
        const totalNftsEl = document.getElementById('totalNfts');
        const activeAuctionsEl = document.getElementById('activeAuctions');
        const totalVolumeEl = document.getElementById('totalVolume');
        const topBidderEl = document.getElementById('topBidder');
        
        if(totalNftsEl) totalNftsEl.textContent = '1,248';
        if(activeAuctionsEl) activeAuctionsEl.textContent = '86';
        if(totalVolumeEl) totalVolumeEl.textContent = '1,245.67 ETH';
        if(topBidderEl) topBidderEl.textContent = '0x72e2...325e';
    }
    
    // 加载拍卖列表
    function loadAuctions() {
        // 示例数据 - 在实际应用中，这些数据应从后端API获取
        const auctions = [
            {
                id: 1,
                title: "Digital Art Collection #001",
                creator: "0x1234...5678",
                currentBid: "2.5",
                timeLeft: "2天3小时",
                image: "🎨"
            },
            {
                id: 2,
                title: "Crypto Punks Variant",
                creator: "0xabcd...efgh",
                currentBid: "5.2",
                timeLeft: "1天8小时",
                image: "🖼️"
            },
            {
                id: 3,
                title: "Virtual Real Estate #404",
                creator: "0xijkl...mnop",
                currentBid: "8.9",
                timeLeft: "5天12小时",
                image: "🏙️"
            },
            {
                id: 4,
                title: "Animated Character #001",
                creator: "0xqrst...uvwx",
                currentBid: "1.7",
                timeLeft: "3天5小时",
                image: "🦸"
            },
            {
                id: 5,
                title: "Music NFT Album",
                creator: "0x1234...5678",
                currentBid: "3.8",
                timeLeft: "1天1小时",
                image: "🎵"
            },
            {
                id: 6,
                title: "3D Sculpture Art",
                creator: "0x9876...5432",
                currentBid: "6.4",
                timeLeft: "4天7小时",
                image: "🎭"
            }
        ];
        
        auctionGrid.innerHTML = '';
        
        auctions.forEach(auction => {
            const nftCard = document.createElement('div');
            nftCard.className = 'nft-card';
            nftCard.innerHTML = `
                <div class="nft-image">${auction.image}</div>
                <div class="nft-info">
                    <h3 class="nft-title">${auction.title}</h3>
                    <div class="nft-creator">
                        <span>创建者 ${auction.creator}</span>
                    </div>
                    <div class="nft-price">
                        <div>
                            <div class="current-bid">当前出价: <span>${auction.currentBid} ETH</span></div>
                            <div class="time-left">剩余时间: <span>${auction.timeLeft}</span></div>
                        </div>
                        <button class="bid-btn" data-nft-id="${auction.id}">出价</button>
                    </div>
                </div>
            `;
            
            // 添加点击事件监听器
            nftCard.addEventListener('click', () => openNftDetail(auction));
            
            // 为出价按钮添加事件监听器
            const bidButton = nftCard.querySelector('.bid-btn');
            bidButton.addEventListener('click', function(e) {
                e.stopPropagation(); // 阻止冒泡，防止同时触发卡片点击事件
                placeBid(auction.id);
            });
            
            auctionGrid.appendChild(nftCard);
        });
    }
    
    // 打开NFT详情模态框
    function openNftDetail(nft) {
        const modal = document.getElementById('nftModal');
        const modalBody = document.getElementById('modalBody');
        
        if(!modal || !modalBody) return;
        
        modalBody.innerHTML = `
            <img src="https://placehold.co/600x400?text=NFT+Image" alt="${nft.title}" class="nft-detail-image">
            <div class="nft-detail-info">
                <h2>${nft.title}</h2>
                <p><strong>创建者:</strong> ${nft.creator}</p>
                <p><strong>当前出价:</strong> ${nft.currentBid} ETH</p>
                <p><strong>拍卖剩余时间:</strong> ${nft.timeLeft}</p>
                <div class="bid-form">
                    <input type="number" placeholder="输入您的出价" id="modalBidAmount">
                    <button id="confirmModalBid">确认出价</button>
                </div>
            </div>
        `;
        
        modal.style.display = 'block';
        
        // 为模态框内的按钮添加事件监听器
        const confirmButton = document.getElementById('confirmModalBid');
        if(confirmButton) {
            confirmButton.addEventListener('click', () => confirmBid(nft.id));
        }
        
        // 关闭模态框事件
        const closeBtn = document.querySelector('.close');
        if(closeBtn) {
            closeBtn.onclick = function() {
                modal.style.display = 'none';
            };
        }
        
        window.onclick = function(event) {
            if (event.target === modal) {
                modal.style.display = 'none';
            }
        };
    }
    
    // 模拟出价功能
    function placeBid(nftId) {
        alert(`准备对ID为${nftId}的NFT进行出价`);
    }
    
    function confirmBid(nftId) {
        const bidAmount = document.getElementById('modalBidAmount').value;
        if (!bidAmount || parseFloat(bidAmount) <= 0) {
            alert('请输入有效的出价金额');
            return;
        }
        
        // 在实际应用中，这里会调用智能合约进行出价
        alert(`已成功对NFT #${nftId} 出价 ${bidAmount} ETH`);
        document.getElementById('nftModal').style.display = 'none';
    }

    
    
    // 页面加载时初始化
    loadStats();
});

    //退出登录
    function loginOut() {
        window.localStorage.removeItem('wallet');
        window.localStorage.removeItem('connectedAccount');
        window.location.reload();
    }