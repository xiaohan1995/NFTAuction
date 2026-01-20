class Eth { 
    constructor() {
        this.provider = null;
        this.signer = null;
        this.account = null;
        this.contracts = {};
    }
    async init() { 
        //检查是否安装了MetaMask
        if (typeof window.ethereum === 'undefined') {
            throw new Error('MetaMask is not installed');
        }
        
        //创建provider
        this.provider = new ethers.providers.Web3Provider(window.ethereum);
       
        //设置监听器
        this.setupListeners();
        //检查连接状态
        await this.checkConnection();
        
        // 检查并切换到本地测试网络
        await this.switchToTestnet();
    }

    // 检查并切换到测试网络
    async switchToTestnet() {
        try {
            // 获取当前链ID
            const chainId = await window.ethereum.request({ method: 'eth_chainId' });
            console.log('当前链ID:', chainId);
            
            // 本地测试网络的链ID通常是31337 (anvil/ganache默认)
            const localChainId = '0x7a69'; // 31337的十六进制表示
            if (chainId !== localChainId) {
                try {
                    // 尝试切换到本地测试网络
                    await window.ethereum.request({
                        method: 'wallet_switchEthereumChain',
                        params: [{ chainId: localChainId }],
                    });
                    console.log('已切换到本地测试网络');
                } catch (switchError) {
                    // 如果网络不存在，则添加该网络
                    if (switchError.code === 4902) {
                        try {
                            await window.ethereum.request({
                                method: 'wallet_addEthereumChain',
                                params: [{
                                    chainId: localChainId,
                                    chainName: 'Local Test Network',
                                    rpcUrls: ['http://127.0.0.1:8545'], // Anvil默认端口
                                    nativeCurrency: {
                                        name: 'Ether',
                                        symbol: 'ETH',
                                        decimals: 18
                                    },
                                    blockExplorerUrls: null,
                                }]
                            });
                            console.log('已添加本地测试网络');
                        } catch (addError) {
                            console.error('添加本地测试网络失败:', addError);
                            throw addError;
                        }
                    } else {
                        console.error('切换网络失败:', switchError);
                        throw switchError;
                    }
                }
            }
        } catch (error) {
            console.error('检查网络失败:', error);
            throw error;
        }
    }

    //设置监听器
    async setupListeners() { 
        window.ethereum.on('accountsChanged', (accounts) => {
            if (accounts.length === 0) {
                this.disconnect();
                this.updateUIConnected(false);
            } else {
                // 更新账户信息
                this.account = accounts[0];
                this.signer = this.provider.getSigner();
                this.updateUIConnected(true);
            }
        });
        window.ethereum.on('chainChanged', () => {
            // 当切换链时，刷新页面或重新初始化
            console.log('网络已更改');
            // 刷新连接状态
            this.checkConnection();
            // 触发全局事件
            this.updateUIConnected(!!this.account);
        });
    }

    //检查连接状态
    async checkConnection() { 
        try {
            // 先尝试从localStorage恢复账户信息
            const savedAccount = localStorage.getItem('connectedAccount');
            
            if (savedAccount) {
                // console.log('发现保存的账户:', savedAccount);
                
                // 等待ethereum API就绪
                if (typeof window.ethereum === 'undefined') {
                    console.error('MetaMask未安装或不可用');
                    return;
                }
                
                // 创建provider（如果还没有的话）
                if (!this.provider) {
                    this.provider = new ethers.providers.Web3Provider(window.ethereum);
                }
                
                // 获取当前钱包中的账户
                const currentAccounts = await window.ethereum.request({ method: 'eth_accounts' });
                
                // console.log('当前钱包账户:', currentAccounts);
                
                // 检查保存的账户是否与当前可用账户之一匹配
                if (currentAccounts && currentAccounts.length > 0) {
                    // 查找匹配的账户
                    const matchedAccount = currentAccounts.find(acc => 
                        acc.toLowerCase() === savedAccount.toLowerCase()
                    );
                    
                    if (matchedAccount) {
                        // 账户匹配，恢复连接
                        this.account = matchedAccount;
                        this.signer = this.provider.getSigner();
                        
                        // 检查并切换到本地测试网络
                        await this.switchToTestnet();
                        
                        // console.log('钱包连接已恢复:', this.account);
                        this.updateUIConnected(true);
                        return;
                    } else {
                        // console.log('保存的账户与当前钱包账户不匹配');
                        // 账户不匹配，清除保存的数据
                        localStorage.removeItem('connectedAccount');
                    }
                } else {
                    // console.log('当前钱包未连接任何账户');
                }
            }
            
            // 如果localStorage中没有保存的账户，或者验证失败，则检查当前连接状态
            const accounts = await window.ethereum.request({ method: 'eth_accounts' });
            if (accounts.length > 0) {
                // 使用当前已连接的第一个账户
                this.account = accounts[0];
                
                // 确保provider存在
                if (!this.provider) {
                    this.provider = new ethers.providers.Web3Provider(window.ethereum);
                }
                
                this.signer = this.provider.getSigner();
                
                // 检查并切换到本地测试网络
                await this.switchToTestnet();
                
                // 保存连接状态到localStorage（以防之前没有保存）
                localStorage.setItem('connectedAccount', this.account);
                
                console.log('检测到已存在的连接:', this.account);
                this.updateUIConnected(true);
            } else {
                console.log('未检测到已连接的钱包账户');
                this.updateUIConnected(false);
            }
        } catch (error) {
            console.error('检查链接失败', error);
            // 如果出错也清除保存的数据
            localStorage.removeItem('connectedAccount');
            this.updateUIConnected(false);
        }
    }

    //连接钱包
    async connectWallet() { 
        try {
            const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
            if (accounts && accounts.length > 0) {
                this.account = accounts[0];
                this.signer = this.provider.getSigner(); // 使用现有的provider获取signer
                
                // 保存连接状态到localStorage
                localStorage.setItem('connectedAccount', this.account);
                
                console.log('已连接钱包:', this.account);
                this.updateUIConnected(true);
            }
        } catch (error) {
            if (error.code === 4001) {
                console.log('用户拒绝了连接');
            } else {
                console.error('连接钱包失败', error);
            }
        }
    }

    //断开连接
    async disconnect() { 
        this.account = null;
        this.signer = null;
        this.contracts = {};
        this.provider = null;
        
        // 清除保存的连接状态
        localStorage.removeItem('connectedAccount');
        
        this.updateUIConnected(false);
    }
    
    // 更新UI连接状态的辅助方法
    updateUIConnected(connected) {
        // 触发全局事件通知UI更新
        window.dispatchEvent(new CustomEvent('walletConnectionUpdated', {
            detail: { connected, account: this.account }
        }));
    }

    //加载合约
    async loadContract(address, abi) { 
        if (!this.signer) {
            throw new Error('请先连接钱包');
        }
        const contract = new ethers.Contract(address, abi, this.signer);
        this.contracts[address] = contract;
        return contract;
    }

    //调用合约函数
    async callContractFunction(contractAddress, functionName, ...args) {
        if (!this.contracts[contractAddress]) {
            throw new Error('合约未加载');
        }
        const contract = this.contracts[contractAddress];
        // 检查最后一个参数是否是交易选项对象
        if (args.length > 0 && typeof args[args.length - 1] === 'object' && 
            (args[args.length - 1].hasOwnProperty('value') || 
             args[args.length - 1].hasOwnProperty('gasLimit') ||
             args[args.length - 1].hasOwnProperty('gasPrice'))) {
            // 最后一个参数是交易选项，提取出来
            const options = args.pop();
            return await contract[functionName](...args, options);
        } else {
            // 没有交易选项，正常调用
            return await contract[functionName](...args);
        }
    }

    //读取余额
    async getBalance() {
        if (!this.account) {
            throw new Error('请先连接钱包');
        }
        try {
            const balance = await this.provider.getBalance(this.account);
            return ethers.utils.formatEther(balance); // 返回格式化后的以太币余额
        } catch (error) {
            console.error('获取余额失败', error);
            throw error;
        }
    }
}
// 初始化window.eth对象
if (typeof window !== 'undefined') {
    window.eth = window.eth || new Eth();
    
    // 页面加载完成后自动尝试恢复连接
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function() {
            // 延迟一点时间确保ethereum完全加载
            setTimeout(() => {
                if (window.eth && typeof window.eth.init === 'function') {
                    window.eth.checkConnection();
                }
            }, 500);
        });
    } else {
        // 如果文档已经加载完成，则直接执行
        setTimeout(() => {
            if (window.eth && typeof window.eth.init === 'function') {
                window.eth.checkConnection();
            }
        }, 500);
    }
}