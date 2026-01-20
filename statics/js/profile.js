// /Users/xiaohan/Downloads/work/web3/go-ethereum/NFTAuction/statics/js/profile.js
document.addEventListener('DOMContentLoaded', function() {
    // 初始化钱包连接按钮
    const walletBtn = document.getElementById('walletBtn');
    
    // 更新钱包按钮状态的函数
    function updateWalletButton(account) {
        if (walletBtn) {
            if (account) {
                walletBtn.textContent = `${account.substring(0, 6)}...${account.substring(account.length-4)}`;
                walletBtn.disabled = true;
                
                // 更新用户信息
                updateUserProfile(account);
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
    
    // 更新用户信息
    function updateUserProfile(account) {
        document.getElementById('userWalletAddress').textContent = account;
        document.getElementById('settingsWalletAddress').textContent = account;
    }
    
    // 侧边栏导航切换
    const navLinks = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('.profile-section');
    
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            
            // 移除所有激活状态
            navLinks.forEach(l => l.classList.remove('active'));
            sections.forEach(section => section.classList.remove('active'));
            
            // 添加当前激活状态
            this.classList.add('active');
            
            // 显示对应区域
            const targetSection = document.getElementById(this.getAttribute('href').substring(1));
            if(targetSection) {
                targetSection.classList.add('active');
            }
        });
    });
    
    // 添加属性行功能
    const addPropertyBtn = document.getElementById('addProperty');
    if(addPropertyBtn) {
        addPropertyBtn.addEventListener('click', function() {
            const container = document.querySelector('.properties-container');
            const newRow = document.createElement('div');
            newRow.className = 'property-row';
            newRow.innerHTML = `
                <input type="text" placeholder="属性名" class="property-name">
                <input type="text" placeholder="属性值" class="property-value">
                <button type="button" class="remove-property">-</button>
            `;
            container.insertBefore(newRow, addPropertyBtn);
            
            // 为删除按钮添加事件
            newRow.querySelector('.remove-property').addEventListener('click', function() {
                container.removeChild(newRow);
            });
        });
    }
    
    // 为现有的删除按钮添加事件
    document.querySelectorAll('.remove-property').forEach(button => {
        button.addEventListener('click', function() {
            const row = this.parentElement;
            row.parentElement.removeChild(row);
        });
    });
    
    // 创建拍卖表单提交
    const createAuctionForm = document.querySelector('.create-auction-form');
    if(createAuctionForm) {
        createAuctionForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            // 获取表单数据
            const formData = {
                // name: document.getElementById('nftName').value,
                description: document.getElementById('nftDescription').value,
                startingPrice: document.getElementById('startingPrice').value,
                reservePrice: document.getElementById('reservePrice').value,
                startDate: document.getElementById('startDate').value,
                endDate: document.getElementById('endDate').value
            };
            
            // 收集属性
            const properties = [];
            document.querySelectorAll('.property-row').forEach(row => {
                const nameInput = row.querySelector('.property-name');
                const valueInput = row.querySelector('.property-value');
                if(nameInput.value && valueInput.value) {
                    properties.push({
                        name: nameInput.value,
                        value: valueInput.value
                    });
                }
            });
            
            // 这里应该调用智能合约创建拍卖
            console.log('创建拍卖:', formData, properties);
            alert('拍卖创建成功！');
        });
    }


    
    // 铸造NFT功能
    const mintNFTBtn = document.getElementById('mintNFTBtn');
    if(mintNFTBtn) {
        mintNFTBtn.addEventListener('click', async function() {
            // 检查钱包是否已连接
            if (!window.eth || !window.eth.account) {
                alert('请先连接钱包');
                return;
            }
        
            const nftDescription = document.getElementById('mintNFTDescription').value;
            const nftImageFile = document.getElementById('mintNFTImage').value;
            
            
            // 这里应该调用智能合约铸造NFT
            console.log('铸造NFT:', { description: nftDescription, image: nftImageFile });

            //调用eth.js中的合约方法铸造NFT (假设合约地址和方法名已知)
            try {
                
                const contractAddress = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512"; // 替换为实际的NFT合约地址
                const NFTH_ABIJSON = [
                    {
                        "type": "function",
                        "name": "mint",
                        "inputs": [
                            {
                                "name": "uri",
                                "type": "string",
                                "internalType": "string"
                            }
                        ],
                        "outputs": [
                            {
                                "name": "",
                                "type": "uint256",
                                "internalType": "uint256"
                            }
                        ],
                        "stateMutability": "payable"
                    }
                ]
                //加载合约
                window.eth.loadContract(contractAddress, NFTH_ABIJSON);
                console.log('合约已加载');
                // 获取铸造费用（示例：0.01 ETH）
                const mintFee = 0.01; // 从页面元素获取铸造费用，默认0.1 ETH
                const valueInEth = ethers.utils.parseEther(mintFee.toString()); // 将ETH转换为Wei
                // 获取当前gas价格和估算gas限制
                let gasPrice, gasLimit;
                try {
                    gasPrice = await this.provider.getGasPrice();
                    // 增加gas价格以确保交易能被快速处理
                    gasPrice = gasPrice.mul(120).div(100); // 增加20%
                } catch (e) {
                    // 如果无法获取gas价格，使用默认值
                    gasPrice = ethers.utils.parseUnits('20', 'gwei');
                }
                // 准备交易选项，包括要发送的ETH金额
                const options = {
                    value: valueInEth,
                    gasLimit: ethers.BigNumber.from(500000), // 设置合理的gas限制
                    gasPrice: gasPrice
                };

                const functionName = "mint"; // 替换为实际的铸造函数名
                const result = await window.eth.callContractFunction(contractAddress, functionName, nftImageFile,options);
                console.log('铸造结果:', result);
                alert('NFT铸造成功！');
            } catch (error) {
                console.error('铸造NFT失败:', error);
                if(error.message.includes('insufficient funds')) {
                    alert('账户余额不足，无法支付gas费用和铸造费用。错误详情：' + error.message);
                } else {
                    alert('NFT铸造失败，请检查控制台错误信息: ' + error.message);
                }
            }
            
            
        });
    }

    


});


async function createAuction(auctionData) { 
    // 检查钱包是否已连接
    if (!window.eth || !window.eth.account) {
        alert('请先连接钱包');
        return;
    }
    console.log('创建拍卖:', auctionData);
    
    // 在创建拍卖之前，先给拍卖合约授权NFT转移权
    // 获取NFT合约地址和拍卖合约地址
    const nftContractAddress = auctionData.contractAddress; // 使用传入的NFT合约地址
    const auctionContractAddress = "0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9"; // 拍卖合约地址
    
    // 从NFThan.json中获取NFT合约ABI
    const NFT_ABI = [
        {
            "type": "function",
            "name": "approve",
            "inputs": [
                {
                    "name": "to",
                    "type": "address",
                    "internalType": "address"
                },
                {
                    "name": "tokenId",
                    "type": "uint256",
                    "internalType": "uint256"
                }
            ],
            "outputs": [],
            "stateMutability": "nonpayable"
        },
        {
            "type": "function",
            "name": "setApprovalForAll",
            "inputs": [
                {
                    "name": "operator",
                    "type": "address",
                    "internalType": "address"
                },
                {
                    "name": "approved",
                    "type": "bool",
                    "internalType": "bool"
                }
            ],
            "outputs": [],
            "stateMutability": "nonpayable"
        },
        {
            "type": "function",
            "name": "getApproved",
            "inputs": [
                {
                    "name": "tokenId",
                    "type": "uint256",
                    "internalType": "uint256"
                }
            ],
            "outputs": [
                {
                    "name": "",
                    "type": "address",
                    "internalType": "address"
                }
            ],
            "stateMutability": "view"
        },
        {
            "type": "function",
            "name": "isApprovedForAll",
            "inputs": [
                {
                    "name": "owner",
                    "type": "address",
                    "internalType": "address"
                },
                {
                    "name": "operator",
                    "type": "address",
                    "internalType": "address"
                }
            ],
            "outputs": [
                {
                    "name": "",
                    "type": "bool",
                    "internalType": "bool"
                }
            ],
            "stateMutability": "view"
        },
        {
            "type": "function",
            "name": "ownerOf",
            "inputs": [
                {
                    "name": "tokenId",
                    "type": "uint256",
                    "internalType": "uint256"
                }
            ],
            "outputs": [
                {
                    "name": "",
                    "type": "address",
                    "internalType": "address"
                }
            ],
            "stateMutability": "view"
        }
    ];
    
    try {
        // 先检查NFT是否已经被授权给拍卖合约
        console.log('检查NFT授权状态...');
        window.eth.loadContract(nftContractAddress, NFT_ABI);
        
        // 检查特定NFT是否已被授权给拍卖合约
        const approvedAddress = await window.eth.callContractFunction(
            nftContractAddress,
            "getApproved", 
            auctionData.tokenId
        );
        
        console.log('当前NFT授权地址:', approvedAddress);
        
        if(approvedAddress.toLowerCase() !== auctionContractAddress.toLowerCase()) {
            console.log('NFT尚未授权给拍卖合约，正在授权...');
            // 调用 approve 函数，授权拍卖合约可以转移指定的NFT
            const approveResult = await window.eth.callContractFunction(
                nftContractAddress,
                "approve", 
                auctionContractAddress,  // 授权给拍卖合约
                auctionData.tokenId      // 指定NFT的tokenId
            );
            
            // 等待交易确认
            const approveReceipt = await approveResult.wait();
            if(approveReceipt.status === 1) {
                console.log('NFT授权成功！');
            } else {
                console.error('NFT授权失败，交易被回滚');
                alert('NFT授权失败，请检查控制台错误信息');
                return;
            }
        } else {
            console.log('NFT已经授权给拍卖合约，无需重复授权');
        }
        
    } catch (error) {
        console.error('检查或执行NFT授权失败:', error);
        if (error.receipt) {
            console.error('交易收据:', error.receipt);
        }
        alert('NFT授权失败，请检查控制台错误信息: ' + error.message);
        return;
    }
    
    // 授权成功后，再调用拍卖合约创建拍卖
    const auctionContractAddressForAuction = "0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9"; // 拍卖合约地址
    const NFTA_ABIJSON = [
        {
            "type": "function",
            "name": "createAuction",
            "inputs": [
                {
                    "name": "_nftContract",
                    "type": "address",
                    "internalType": "address"
                },
                {
                    "name": "_tokenId",
                    "type": "uint256",
                    "internalType": "uint256"
                },
                {
                    "name": "_start_price",
                    "type": "uint256",
                    "internalType": "uint256"
                },
                {
                    "name": "_end_time",
                    "type": "uint256",
                    "internalType": "uint256"
                }
            ],
            "outputs": [
                {
                    "name": "",
                    "type": "uint256",
                    "internalType": "uint256"
                }
            ],
            "stateMutability": "nonpayable"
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
    // 准备交易选项，包括要发送的ETH金额
    const options = {
        gasLimit: ethers.BigNumber.from(500000), // 设置合理的gas限制
        gasPrice: gasPrice
    };
    const functionName = "createAuction";
    try{
        console.log('准备调用合约函数，参数:', {
            nftContract: auctionData.contractAddress,
            tokenId: auctionData.tokenId,
            startingPrice: auctionData.startingPrice,
            endTime: auctionData.endTime
        });
        // 确保价格以wei为单位
        const priceInWei = ethers.utils.parseEther(auctionData.startingPrice.toString());
        
        const result = await window.eth.callContractFunction(
            auctionContractAddressForAuction,
            functionName, 
            auctionData.contractAddress, 
            auctionData.tokenId, 
            priceInWei, 
            auctionData.endTime, 
            options
        );
        // 等待交易被确认
        const receipt = await result.wait();
        console.log('交易收据:', receipt);
        
        if(receipt.status === 1) {
            console.log('拍卖创建成功！');
            alert('拍卖创建成功！');
        } else {
            console.error('拍卖创建失败，交易被回滚');
            alert('拍卖创建失败，请检查控制台错误信息');
        }
    }catch(error) {
        console.error('创建拍卖失败:', error);
        if (error.receipt) {
            console.error('交易收据:', error.receipt);
        }
        alert('创建拍卖失败，请检查控制台错误信息: ' + error.message);
    }
}

// ... existing code ...

// 添加结束拍卖功能
async function endAuction(auctionId) {
    // 检查钱包是否已连接
    if (!window.eth || !window.eth.account) {
        alert('请先连接钱包');
        return;
    }

    console.log('结束拍卖，拍卖ID:', auctionId);

    try {
        // 拍卖合约地址
        const auctionContractAddress = "0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9";
        
        // 拍卖合约ABI - 包含endAuction函数
        const NFTA_ABIJSON = [
            {
                "type": "function",
                "name": "endAuction",
                "inputs": [
                    {
                        "name": "_auctionId",
                        "type": "uint256",
                        "internalType": "uint256"
                    }
                ],
                "outputs": [],
                "stateMutability": "nonpayable"
            }
        ];

        // 加载合约
        window.eth.loadContract(auctionContractAddress, NFTA_ABIJSON);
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

        // 准备交易选项
        const options = {
            gasLimit: ethers.BigNumber.from(500000), // 设置合理的gas限制
            gasPrice: gasPrice
        };

        const functionName = "endAuction";

        // 将auctionId转换为BigNumber
        const auctionIdBN = ethers.BigNumber.from(auctionId.toString());

        console.log('准备调用合约函数，参数:', {
            auctionId: auctionIdBN.toString()
        });

        // 调用合约函数结束拍卖
        const result = await window.eth.callContractFunction(
            auctionContractAddress,
            functionName,
            auctionIdBN,
            options
        );

        // 等待交易被确认
        const receipt = await result.wait();
        console.log('交易收据:', receipt);

        if (receipt.status === 1) {
            console.log('拍卖结束成功！');
            alert('拍卖结束成功！');
            // 可以在这里添加页面刷新或其他UI更新逻辑
            return true;
        } else {
            console.error('拍卖结束失败，交易被回滚');
            alert('拍卖结束失败，交易被回滚');
            return false;
        }
    } catch (error) {
        console.error('结束拍卖失败:', error);
        if (error.receipt) {
            console.error('交易收据:', error.receipt);
        }
        
        // 根据错误类型提供更具体的错误信息
        if (error.message.includes('insufficient funds')) {
            alert('账户余额不足，无法支付gas费用。错误详情：' + error.message);
        } else if (error.message.includes('auction not ended')) {
            alert('拍卖尚未结束，无法提前终止。');
        } else if (error.message.includes('auction already ended')) {
            alert('拍卖已经结束。');
        } else {
            alert('结束拍卖失败，请检查控制台错误信息: ' + error.message);
        }
        return false;
    }
}
