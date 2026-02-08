import { _decorator, Component, Node, RichText, CCString } from 'cc';
const { ccclass, property } = _decorator;

/**
 * 事件模式枚举
 */
enum EventMode {
    PERMANENT = 'permanent',      // 永久生效（最终乘算）
    IMMEDIATE = 'immediate',      // 立刻执行（增减属性值）
    TIME_BASED = 'time_based'     // 随时间变动（每小时变动）
}

/**
 * 事件接口定义
 */
interface MarketEvent {
    eventName: string;           // 事件名称
    mode: EventMode;             // 事件模式
    intensity: number;           // 事件力度（浮点数）
    targetProduct?: string;      // 受影响的商品名（可选，不填则影响管控力度）
    startTime?: number;          // 事件开始时间（小时）
    duration?: number;           // 事件持续时间（小时，仅time_based需要）
}

/**
 * 商品属性数据
 */
interface ProductData {
    scarcity: number;           // 稀缺度 (1-10)
    liquidity: number;          // 流通度 (0-10)
    transparency: number;       // 信息透明度 (1-10)
}

/**
 * 历史记录数据点
 */
interface HistoryDataPoint {
    time: number;               // 时间（小时）
    productName: string;        // 商品名
    scarcity: number;
    liquidity: number;
    transparency: number;
    controlIntensity: number;
}

/**
 * 市场系统主类
 * 模拟市场中商品的动态属性变化，包括稀缺度、流通度、透明度和管控力度
 */
@ccclass('MarketSystem')
export class MarketSystem extends Component {

    // ==================== UI节点引用 ====================
    @property(Node)
    propertyNameLayout: Node = null!;  // 属性名排序Layout节点

    @property(Node)
    propertyValueLayout: Node = null!; // 属性值排序Layout节点

    @property(RichText)
    propertyNameText: RichText = null!; // 属性名RichText节点

    @property(RichText)
    propertyValueText: RichText = null!; // 属性值RichText节点

    // ==================== 测试功能 ====================
    @property({ type: CCString, tooltip: '测试商品名称（多个用逗号分隔）' })
    testProductNames: string = '';

    // ==================== 核心数据结构 ====================

    // 商品稀缺度字典 {商品名: 稀缺度值(1-10)}
    private scarcityDict: Map<string, number> = new Map();

    // 商品流通度字典 {商品名: 流通度值(0-10)}
    private liquidityDict: Map<string, number> = new Map();

    // 商品透明度字典 {商品名: 透明度值(1-10)}
    private transparencyDict: Map<string, number> = new Map();

    // 市场管控力度 (1-10)
    private controlIntensity: number = 5;

    // 当前时间（24小时制，单位：小时）
    private currentTime: number = 0;

    // 上次结算时间
    private lastSettlementTime: number = 0;

    // 活跃事件列表
    private activeEvents: MarketEvent[] = [];

    // 历史数据记录（用于绘制图表）
    private historyData: HistoryDataPoint[] = [];

    // ==================== 默认影响因子 ====================

    // 稀缺度影响因子（默认值）
    private readonly DEFAULT_SCARCITY_FACTORS = {
        merchantHoarding: 1.0,      // 大商人囤积（默认无影响）
        supplyStrategy: 1.0,        // 生产供给策略
        panicEmotion: 1.0,          // 恐慌情绪
        naturalDecay: 0.995         // 自然损耗（每半小时）
    };

    // 流通度影响因子（默认值）
    private readonly DEFAULT_LIQUIDITY_FACTORS = {
        platformInfra: 1.0,         // 平台基础设施
        standardization: 1.0,       // 标准化程度
        participantActivity: 1.0,   // 参与者活跃度
        regulation: 1.0             // 法规限制
    };

    // 透明度影响因子（默认值）
    private readonly DEFAULT_TRANSPARENCY_FACTORS = {
        disclosure: 1.0,            // 强制披露
        manipulation: 1.0,          // 信息操纵
        verification: 1.0,          // 验证技术
        literacy: 1.0               // 信息甄别能力
    };

    // 动态创建的UI节点数组
    private dynamicNameNodes: RichText[] = [];
    private dynamicValueNodes: RichText[] = [];

    // ==================== 生命周期 ====================

    start() {
        console.log('[MarketSystem] 市场系统启动');
        this.initializeTestData();

        // 延迟执行自动显示，确保节点已完全初始化
        this.scheduleOnce(() => {
            this.autoDisplayMaotai();
        }, 0.1);
    }

    update(deltaTime: number) {
        // 每帧检查是否需要半小时结算
        // deltaTime为秒，需要外部设置时间流速
    }

    // ==================== 初始化功能 ====================

    /**
     * 初始化测试数据
     */
    private initializeTestData(): void {
        // 添加几个示例商品
        this.addProduct('黄金', 7, 8, 6);
        this.addProduct('比特币', 6, 9, 7);
        this.addProduct('茅台酒', 8, 5, 5);
        this.addProduct('iPhone', 5, 7, 8);

        console.log('[MarketSystem] 测试数据初始化完成');
    }

    /**
     * 添加商品到市场
     * @param productName 商品名称
     * @param scarcity 初始稀缺度 (1-10，默认5)
     * @param liquidity 初始流通度 (0-10，默认5)
     * @param transparency 初始透明度 (1-10，默认5)
     */
    public addProduct(
        productName: string,
        scarcity: number = 5,
        liquidity: number = 5,
        transparency: number = 5
    ): void {
        this.scarcityDict.set(productName, this.clamp(scarcity, 1, 10));
        this.liquidityDict.set(productName, this.clamp(liquidity, 0, 10));
        this.transparencyDict.set(productName, this.clamp(transparency, 1, 10));

        console.log(`[MarketSystem] 添加商品: ${productName}`);
    }

    /**
     * 移除商品
     * @param productName 商品名称
     */
    public removeProduct(productName: string): void {
        this.scarcityDict.delete(productName);
        this.liquidityDict.delete(productName);
        this.transparencyDict.delete(productName);

        console.log(`[MarketSystem] 移除商品: ${productName}`);
    }

    // ==================== 事件系统 ====================

    /**
     * 接收外部事件并应用到市场
     * @param event 事件对象
     * @returns 如果是time_based事件，返回变动值；否则返回null
     *
     * 事件模式说明：
     * - permanent: 事件力度作为乘数永久影响计算（intensity为乘数，如1.2表示增强20%）
     * - immediate: 事件力度立即增减属性值（intensity为增量，如+2或-1.5）
     * - time_based: 事件力度为每小时变动幅度（intensity为每小时增量）
     */
    public applyEvent(event: MarketEvent): number | null {
        console.log(`[MarketSystem] 应用事件: ${event.eventName}, 模式: ${event.mode}, 力度: ${event.intensity}`);

        switch (event.mode) {
            case EventMode.PERMANENT:
                // 永久生效：添加到活跃事件列表
                this.activeEvents.push(event);
                return null;

            case EventMode.IMMEDIATE:
                // 立刻执行：直接修改属性值
                this.applyImmediateEvent(event);
                return null;

            case EventMode.TIME_BASED:
                // 随时间变动：添加到活跃事件，并设置开始时间
                event.startTime = this.currentTime;
                this.activeEvents.push(event);
                return 0; // 初始变动为0

            default:
                console.error(`[MarketSystem] 未知事件模式: ${event.mode}`);
                return null;
        }
    }

    /**
     * 立即应用事件效果
     * @param event 事件对象
     */
    private applyImmediateEvent(event: MarketEvent): void {
        if (event.targetProduct) {
            // 影响特定商品
            const scarcity = this.scarcityDict.get(event.targetProduct) || 5;
            const newScarcity = this.clamp(scarcity + event.intensity, 1, 10);
            this.scarcityDict.set(event.targetProduct, newScarcity);

            console.log(`[MarketSystem] ${event.targetProduct} 稀缺度变化: ${scarcity} -> ${newScarcity}`);
        } else {
            // 影响管控力度
            this.controlIntensity = this.clamp(this.controlIntensity + event.intensity, 1, 10);
            console.log(`[MarketSystem] 管控力度变化: -> ${this.controlIntensity}`);
        }
    }

    /**
     * 移除事件
     * @param eventName 事件名称
     */
    public removeEvent(eventName: string): void {
        const index = this.activeEvents.findIndex(e => e.eventName === eventName);
        if (index !== -1) {
            this.activeEvents.splice(index, 1);
            console.log(`[MarketSystem] 移除事件: ${eventName}`);
        }
    }

    // ==================== 时间系统 ====================

    /**
     * 设置当前时间
     * @param hours 时间（24小时制，可以是小数如13.5表示13:30）
     *
     * 该函数会检查是否跨越半小时边界，如果跨越则触发结算
     */
    public setTime(hours: number): void {
        const oldTime = this.currentTime;
        this.currentTime = hours % 24; // 保持在0-24范围内

        // 检查是否需要结算（每半小时）
        const oldHalfHour = Math.floor(oldTime * 2);
        const newHalfHour = Math.floor(this.currentTime * 2);

        if (newHalfHour > oldHalfHour) {
            // 计算跨越了多少个半小时
            const halfHoursPassed = newHalfHour - oldHalfHour;
            for (let i = 0; i < halfHoursPassed; i++) {
                this.performSettlement();
            }
        }
    }

    /**
     * 推进时间
     * @param deltaHours 增加的小时数
     */
    public advanceTime(deltaHours: number): void {
        this.setTime(this.currentTime + deltaHours);
    }

    /**
     * 执行半小时结算
     *
     * 结算流程：
     * 1. 应用time_based事件的变动
     * 2. 应用permanent事件的影响因子
     * 3. 应用自然衰减
     * 4. 记录历史数据
     */
    private performSettlement(): void {
        console.log(`[MarketSystem] ===== 半小时结算 (时间: ${this.formatTime(this.currentTime)}) =====`);

        // 处理每个商品
        for (const productName of this.scarcityDict.keys()) {
            this.settleProduct(productName);
        }

        // 记录历史数据
        this.recordHistory();

        this.lastSettlementTime = this.currentTime;
    }

    /**
     * 结算单个商品
     * @param productName 商品名称
     */
    private settleProduct(productName: string): void {
        let scarcity = this.scarcityDict.get(productName) || 5;
        let liquidity = this.liquidityDict.get(productName) || 5;
        let transparency = this.transparencyDict.get(productName) || 5;

        // 1. 应用time_based事件（每半小时的变动）
        for (const event of this.activeEvents) {
            if (event.mode === EventMode.TIME_BASED && event.targetProduct === productName) {
                // 计算事件已运行时间
                const eventRunTime = this.currentTime - (event.startTime || 0);

                // 检查事件是否过期
                if (event.duration && eventRunTime >= event.duration) {
                    console.log(`[MarketSystem] 事件 ${event.eventName} 已过期，将被移除`);
                    continue;
                }

                // 应用每半小时的变动（intensity是每小时，所以除以2）
                scarcity += event.intensity * 0.5;
                console.log(`[MarketSystem] ${productName} 受事件 ${event.eventName} 影响，稀缺度变动: ${event.intensity * 0.5}`);
            }
        }

        // 2. 应用permanent事件（乘算）
        let permanentMultiplier = 1.0;
        for (const event of this.activeEvents) {
            if (event.mode === EventMode.PERMANENT && event.targetProduct === productName) {
                permanentMultiplier *= event.intensity;
            }
        }
        scarcity *= permanentMultiplier;

        // 3. 应用自然衰减（稀缺度缓慢下降）
        scarcity *= this.DEFAULT_SCARCITY_FACTORS.naturalDecay;

        // 4. 限制范围
        scarcity = this.clamp(scarcity, 1, 10);
        liquidity = this.clamp(liquidity, 0, 10);
        transparency = this.clamp(transparency, 1, 10);

        // 5. 更新数据
        this.scarcityDict.set(productName, scarcity);
        this.liquidityDict.set(productName, liquidity);
        this.transparencyDict.set(productName, transparency);
    }

    // ==================== 查询功能 ====================

    /**
     * 获取商品的完整属性
     * @param productName 商品名称
     * @returns [稀缺度, 流通度, 透明度, 管控力度] 如果商品不存在返回null
     *
     * 输出说明：
     * - 返回数组的4个元素依次为：稀缺度(1-10)、流通度(0-10)、透明度(1-10)、管控力度(1-10)
     */
    public getProductAttributes(productName: string): number[] | null {
        if (!this.scarcityDict.has(productName)) {
            console.warn(`[MarketSystem] 商品不存在: ${productName}`);
            return null;
        }

        return [
            this.scarcityDict.get(productName) || 5,
            this.liquidityDict.get(productName) || 5,
            this.transparencyDict.get(productName) || 5,
            this.controlIntensity
        ];
    }

    /**
     * 获取管控力度
     * @returns 管控力度 (1-10)
     */
    public getControlIntensity(): number {
        return this.controlIntensity;
    }

    /**
     * 设置管控力度
     * @param value 管控力度 (1-10)
     */
    public setControlIntensity(value: number): void {
        this.controlIntensity = this.clamp(value, 1, 10);
        console.log(`[MarketSystem] 管控力度设置为: ${this.controlIntensity}`);
    }

    /**
     * 获取所有商品列表
     * @returns 商品名称数组
     */
    public getAllProducts(): string[] {
        return Array.from(this.scarcityDict.keys());
    }

    // ==================== 数据记录与统计 ====================

    /**
     * 记录当前时刻的历史数据
     */
    private recordHistory(): void {
        for (const productName of this.scarcityDict.keys()) {
            const dataPoint: HistoryDataPoint = {
                time: this.currentTime,
                productName: productName,
                scarcity: this.scarcityDict.get(productName) || 5,
                liquidity: this.liquidityDict.get(productName) || 5,
                transparency: this.transparencyDict.get(productName) || 5,
                controlIntensity: this.controlIntensity
            };

            this.historyData.push(dataPoint);
        }
    }

    /**
     * 获取历史数据（用于绘制图表）
     * @param productName 商品名称（可选，不填则返回所有商品）
     * @returns 历史数据数组
     *
     * 数据格式说明：
     * - time: 时间（小时，24小时制）
     * - productName: 商品名称
     * - scarcity: 稀缺度
     * - liquidity: 流通度
     * - transparency: 透明度
     * - controlIntensity: 管控力度
     *
     * 使用方法：
     * 1. 可以按照productName筛选特定商品的历史数据
     * 2. 按照time排序即可得到时间序列
     * 3. 绘制图表时，X轴为time，Y轴为各属性值
     * 4. 可以绘制多条线：稀缺度、流通度、透明度、管控力度
     */
    public getHistoryData(productName?: string): HistoryDataPoint[] {
        if (productName) {
            return this.historyData.filter(d => d.productName === productName);
        }
        return this.historyData;
    }

    /**
     * 导出统计数据为JSON格式
     * @returns JSON字符串
     */
    public exportStatisticsJSON(): string {
        const data = {
            currentTime: this.currentTime,
            controlIntensity: this.controlIntensity,
            products: this.getAllProducts().map(name => ({
                name: name,
                scarcity: this.scarcityDict.get(name),
                liquidity: this.liquidityDict.get(name),
                transparency: this.transparencyDict.get(name)
            })),
            activeEvents: this.activeEvents.map(e => ({
                eventName: e.eventName,
                mode: e.mode,
                intensity: e.intensity,
                targetProduct: e.targetProduct,
                startTime: e.startTime,
                duration: e.duration
            })),
            historyData: this.historyData
        };

        return JSON.stringify(data, null, 2);
    }

    /**
     * 清空历史数据
     */
    public clearHistory(): void {
        this.historyData = [];
        console.log('[MarketSystem] 历史数据已清空');
    }

    // ==================== UI显示功能 ====================

    /**
     * 更新测试显示
     * 根据testProductNames字符串显示商品信息
     */
    public updateTestDisplay(): void {
        if (!this.testProductNames || this.testProductNames.trim() === '') {
            console.warn('[MarketSystem] 测试商品名称为空');
            return;
        }

        const productNames = this.testProductNames.split(',').map(s => s.trim()).filter(s => s);

        let nameText = '';
        let valueText = '';

        for (const productName of productNames) {
            const attrs = this.getProductAttributes(productName);

            if (attrs === null) {
                nameText += `<color=#ff0000>商品不存在</color>\n`;
                valueText += `<color=#ff0000>${productName}</color>\n`;
                continue;
            }

            // 获取该商品的活跃事件
            const productEvents = this.activeEvents.filter(e => e.targetProduct === productName);

            // 构建显示文本
            nameText += `商品名\n`;
            nameText += `稀缺度\n`;
            nameText += `流通度\n`;
            nameText += `透明度\n`;
            nameText += `管控力度\n`;

            valueText += `${productName}\n`;
            valueText += `${attrs[0].toFixed(2)}\n`;
            valueText += `${attrs[1].toFixed(2)}\n`;
            valueText += `${attrs[2].toFixed(2)}\n`;
            valueText += `${attrs[3].toFixed(2)}\n`;

            if (productEvents.length > 0) {
                for (const event of productEvents) {
                    nameText += `事件名\n`;
                    nameText += `事件模式\n`;
                    nameText += `事件力度\n`;

                    valueText += `${event.eventName}\n`;
                    valueText += `${this.translateEventMode(event.mode)}\n`;
                    valueText += `${event.intensity}\n`;

                    if (event.mode === EventMode.TIME_BASED && event.duration) {
                        const elapsed = this.currentTime - (event.startTime || 0);
                        const remaining = event.duration - elapsed;
                        nameText += `剩余时间\n`;
                        valueText += `${remaining.toFixed(1)} 小时\n`;
                    }
                }
            }

            nameText += `\n`;
            valueText += `\n`;
        }

        // 更新UI
        if (this.propertyNameText) {
            this.propertyNameText.string = nameText;
        }

        if (this.propertyValueText) {
            this.propertyValueText.string = valueText;
        }

        console.log('[MarketSystem] 测试显示已更新');
    }

    /**
     * 翻译事件模式为中文
     */
    private translateEventMode(mode: EventMode): string {
        switch (mode) {
            case EventMode.PERMANENT: return '永久生效';
            case EventMode.IMMEDIATE: return '立刻执行';
            case EventMode.TIME_BASED: return '随时间变动';
            default: return '未知';
        }
    }

    /**
     * 自动显示茅台酒信息
     * 程序启动时自动调用，查询茅台酒并动态创建RichText节点显示各个属性
     */
    private autoDisplayMaotai(): void {
        const productName = '茅台酒';
        console.log(`[MarketSystem] 自动显示商品信息: ${productName}`);

        // 获取商品属性
        const attrs = this.getProductAttributes(productName);
        if (!attrs) {
            console.error(`[MarketSystem] 商品不存在: ${productName}`);
            return;
        }

        // 检查必要节点是否存在
        if (!this.propertyNameLayout || !this.propertyValueLayout ||
            !this.propertyNameText || !this.propertyValueText) {
            console.error('[MarketSystem] UI节点引用未正确设置');
            return;
        }

        // 清除之前动态创建的节点
        this.clearDynamicNodes();

        // 获取该商品的活跃事件
        const productEvents = this.activeEvents.filter(e => e.targetProduct === productName);

        // 定义要显示的属性列表
        const properties = [
            { name: '商品名', value: productName },
            { name: '稀缺度', value: attrs[0].toFixed(2) },
            { name: '流通度', value: attrs[1].toFixed(2) },
            { name: '透明度', value: attrs[2].toFixed(2) },
            { name: '管控力度', value: attrs[3].toFixed(2) }
        ];

        // 添加事件信息
        if (productEvents.length > 0) {
            for (const event of productEvents) {
                properties.push(
                    { name: '当前事件名', value: event.eventName },
                    { name: '事件模式', value: this.translateEventMode(event.mode) },
                    { name: '当前事件力度', value: event.intensity.toString() }
                );

                // 如果是time_based事件，显示剩余时间
                if (event.mode === EventMode.TIME_BASED && event.duration) {
                    const elapsed = this.currentTime - (event.startTime || 0);
                    const remaining = event.duration - elapsed;
                    properties.push(
                        { name: '当前事件持续时间', value: `${remaining.toFixed(1)} 小时` }
                    );
                }
            }
        } else {
            properties.push(
                { name: '当前事件名', value: '无' },
                { name: '当前事件力度', value: '0' },
                { name: '当前事件持续时间', value: '0 小时' }
            );
        }

        // 为每个属性创建一对RichText节点（属性名和属性值）
        for (const prop of properties) {
            this.createPropertyDisplay(prop.name, prop.value);
        }

        console.log(`[MarketSystem] 已创建 ${properties.length} 对属性显示节点`);
    }

    /**
     * 创建一对属性显示节点（属性名和属性值）
     * @param propertyName 属性名称
     * @param propertyValue 属性值
     */
    private createPropertyDisplay(propertyName: string, propertyValue: string): void {
        // 克隆属性名RichText节点
        const nameNode = this.cloneRichText(this.propertyNameText, propertyName);
        if (nameNode) {
            this.propertyNameLayout.addChild(nameNode);
            this.dynamicNameNodes.push(nameNode.getComponent(RichText)!);
        }

        // 克隆属性值RichText节点
        const valueNode = this.cloneRichText(this.propertyValueText, propertyValue);
        if (valueNode) {
            this.propertyValueLayout.addChild(valueNode);
            this.dynamicValueNodes.push(valueNode.getComponent(RichText)!);
        }
    }

    /**
     * 克隆RichText节点并设置文本
     * @param templateNode 模板RichText节点
     * @param text 要显示的文本
     * @returns 克隆的节点
     */
    private cloneRichText(templateNode: RichText, text: string): Node | null {
        if (!templateNode || !templateNode.node) {
            console.error('[MarketSystem] 模板节点无效');
            return null;
        }

        // 克隆节点
        const clonedNode = templateNode.node.clone();
        if (!clonedNode) {
            console.error('[MarketSystem] 克隆节点失败');
            return null;
        }

        // 设置文本
        const richText = clonedNode.getComponent(RichText);
        if (richText) {
            richText.string = text;
        }

        return clonedNode;
    }

    /**
     * 清除动态创建的节点
     */
    private clearDynamicNodes(): void {
        // 移除所有动态创建的属性名节点
        for (const node of this.dynamicNameNodes) {
            if (node && node.node && node.node.isValid) {
                node.node.removeFromParent();
                node.node.destroy();
            }
        }
        this.dynamicNameNodes = [];

        // 移除所有动态创建的属性值节点
        for (const node of this.dynamicValueNodes) {
            if (node && node.node && node.node.isValid) {
                node.node.removeFromParent();
                node.node.destroy();
            }
        }
        this.dynamicValueNodes = [];

        console.log('[MarketSystem] 已清除所有动态节点');
    }

    /**
     * 刷新显示
     * 重新查询茅台酒信息并更新显示
     */
    public refreshDisplay(): void {
        this.autoDisplayMaotai();
    }

    // ==================== 工具函数 ====================

    /**
     * 限制数值范围
     */
    private clamp(value: number, min: number, max: number): number {
        return Math.max(min, Math.min(max, value));
    }

    /**
     * 格式化时间显示
     */
    private formatTime(hours: number): string {
        const h = Math.floor(hours);
        const m = Math.floor((hours - h) * 60);
        return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
    }

    // ==================== 调试功能 ====================

    /**
     * 打印市场状态
     */
    public printMarketStatus(): void {
        console.log('========== 市场状态 ==========');
        console.log(`当前时间: ${this.formatTime(this.currentTime)}`);
        console.log(`管控力度: ${this.controlIntensity.toFixed(2)}`);
        console.log(`活跃事件数: ${this.activeEvents.length}`);
        console.log('\n商品列表:');

        for (const productName of this.scarcityDict.keys()) {
            const attrs = this.getProductAttributes(productName);
            if (attrs) {
                console.log(`  ${productName}:`);
                console.log(`    稀缺度: ${attrs[0].toFixed(2)}`);
                console.log(`    流通度: ${attrs[1].toFixed(2)}`);
                console.log(`    透明度: ${attrs[2].toFixed(2)}`);
            }
        }

        console.log('==============================');
    }
}
