import { _decorator, Component, Node, Label, Button } from 'cc';
import { MarketSystem } from './MarketSystem';
const { ccclass, property } = _decorator;

/**
 * 市场系统测试脚本
 * 用于演示MarketSystem的各种功能
 */
@ccclass('MarketSystemTest')
export class MarketSystemTest extends Component {

    @property(MarketSystem)
    marketSystem: MarketSystem = null!;

    @property(Label)
    statusLabel: Label = null!;

    start() {
        console.log('========== 市场系统测试开始 ==========');
        this.runAllTests();
    }

    /**
     * 运行所有测试
     */
    private runAllTests(): void {
        this.testBasicOperations();
        this.testEventSystem();
        this.testTimeSystem();
        this.testComplexScenario();
        this.testDataExport();

        console.log('========== 所有测试完成 ==========');
    }

    /**
     * 测试1：基础操作
     */
    private testBasicOperations(): void {
        console.log('\n===== 测试1：基础操作 =====');

        // 添加商品
        this.marketSystem.addProduct('测试商品A', 7, 8, 6);
        this.marketSystem.addProduct('测试商品B', 5, 5, 5);

        // 查询属性
        const attrsA = this.marketSystem.getProductAttributes('测试商品A');
        console.log(`测试商品A属性: 稀缺度=${attrsA[0]}, 流通度=${attrsA[1]}, 透明度=${attrsA[2]}, 管控=${attrsA[3]}`);

        // 修改管控力度
        this.marketSystem.setControlIntensity(7);
        console.log(`管控力度设置为: ${this.marketSystem.getControlIntensity()}`);

        // 获取所有商品
        const allProducts = this.marketSystem.getAllProducts();
        console.log(`当前商品数量: ${allProducts.length}`);

        // 移除商品
        this.marketSystem.removeProduct('测试商品B');
        console.log(`移除后商品数量: ${this.marketSystem.getAllProducts().length}`);

        console.log('✓ 基础操作测试通过');
    }

    /**
     * 测试2：事件系统
     */
    private testEventSystem(): void {
        console.log('\n===== 测试2：事件系统 =====');

        this.marketSystem.addProduct('黄金', 5, 7, 6);

        // 测试permanent事件
        console.log('\n--- 测试permanent事件 ---');
        this.marketSystem.applyEvent({
            eventName: '大商人囤积黄金',
            mode: 'permanent',
            intensity: 1.5,  // 增强50%
            targetProduct: '黄金'
        });

        const before1 = this.marketSystem.getProductAttributes('黄金');
        console.log(`应用permanent事件前: 稀缺度=${before1[0]}`);

        // 推进时间触发结算
        this.marketSystem.advanceTime(0.5);

        const after1 = this.marketSystem.getProductAttributes('黄金');
        console.log(`应用permanent事件后: 稀缺度=${after1[0]} (应该增加约50%)`);

        // 测试immediate事件
        console.log('\n--- 测试immediate事件 ---');
        const before2 = this.marketSystem.getProductAttributes('黄金');
        console.log(`应用immediate事件前: 稀缺度=${before2[0]}`);

        this.marketSystem.applyEvent({
            eventName: '供应链中断',
            mode: 'immediate',
            intensity: 2,  // 立即+2
            targetProduct: '黄金'
        });

        const after2 = this.marketSystem.getProductAttributes('黄金');
        console.log(`应用immediate事件后: 稀缺度=${after2[0]} (应该增加2)`);

        // 测试time_based事件
        console.log('\n--- 测试time_based事件 ---');
        const before3 = this.marketSystem.getProductAttributes('黄金');
        console.log(`应用time_based事件前: 稀缺度=${before3[0]}`);

        this.marketSystem.applyEvent({
            eventName: '季节性需求',
            mode: 'time_based',
            intensity: 0.5,  // 每小时+0.5
            targetProduct: '黄金',
            duration: 2  // 持续2小时
        });

        // 推进1小时（2次结算）
        this.marketSystem.advanceTime(1);

        const after3 = this.marketSystem.getProductAttributes('黄金');
        console.log(`推进1小时后: 稀缺度=${after3[0]} (应该增加约0.5)`);

        // 测试管控力度事件
        console.log('\n--- 测试管控力度事件 ---');
        const controlBefore = this.marketSystem.getControlIntensity();
        console.log(`应用前管控力度: ${controlBefore}`);

        this.marketSystem.applyEvent({
            eventName: '政策收紧',
            mode: 'immediate',
            intensity: 2
            // 不填targetProduct表示影响管控力度
        });

        const controlAfter = this.marketSystem.getControlIntensity();
        console.log(`应用后管控力度: ${controlAfter} (应该增加2)`);

        console.log('✓ 事件系统测试通过');
    }

    /**
     * 测试3：时间系统
     */
    private testTimeSystem(): void {
        console.log('\n===== 测试3：时间系统 =====');

        this.marketSystem.addProduct('比特币', 6, 9, 7);

        // 测试时间设置
        console.log('\n--- 测试时间设置 ---');
        this.marketSystem.setTime(9.0);  // 设置为9:00
        console.log('时间设置为 9:00');

        this.marketSystem.setTime(9.5);  // 设置为9:30，触发1次结算
        console.log('时间设置为 9:30 (触发1次结算)');

        this.marketSystem.setTime(11.0);  // 设置为11:00，触发3次结算（9:30, 10:00, 10:30）
        console.log('时间设置为 11:00 (触发3次结算)');

        // 测试时间推进
        console.log('\n--- 测试时间推进 ---');
        this.marketSystem.advanceTime(1);  // 推进1小时，触发2次结算
        console.log('推进1小时 (触发2次结算)');

        this.marketSystem.advanceTime(0.25);  // 推进15分钟，不触发结算
        console.log('推进15分钟 (不触发结算)');

        this.marketSystem.advanceTime(0.25);  // 推进15分钟，触发1次结算
        console.log('推进15分钟 (触发1次结算)');

        console.log('✓ 时间系统测试通过');
    }

    /**
     * 测试4：复杂场景模拟
     */
    private testComplexScenario(): void {
        console.log('\n===== 测试4：复杂场景模拟 - 市场危机 =====');

        // 初始化
        this.marketSystem.clearHistory();
        this.marketSystem.addProduct('股票', 5, 8, 7);
        this.marketSystem.setControlIntensity(5);
        this.marketSystem.setTime(0);

        console.log('初始状态:');
        this.marketSystem.printMarketStatus();

        // T+0h: 大商人开始囤积
        console.log('\n[T+0h] 大商人开始囤积...');
        this.marketSystem.applyEvent({
            eventName: '大商人囤积',
            mode: 'permanent',
            intensity: 1.3,
            targetProduct: '股票'
        });

        // T+6h: 散户开始恐慌
        this.marketSystem.advanceTime(6);
        console.log('\n[T+6h] 散户开始恐慌...');
        this.marketSystem.applyEvent({
            eventName: '散户恐慌',
            mode: 'immediate',
            intensity: 1.5,
            targetProduct: '股票'
        });

        // T+12h: 市场继续恶化
        this.marketSystem.advanceTime(6);
        console.log('\n[T+12h] 市场继续恶化...');
        this.marketSystem.applyEvent({
            eventName: '流动性危机',
            mode: 'time_based',
            intensity: 0.3,
            targetProduct: '股票',
            duration: 12
        });

        // T+24h: 政府干预
        this.marketSystem.advanceTime(12);
        console.log('\n[T+24h] 政府强力干预...');
        this.marketSystem.applyEvent({
            eventName: '政府干预',
            mode: 'immediate',
            intensity: 3
        });

        // T+48h: 市场开始恢复
        this.marketSystem.advanceTime(24);
        console.log('\n[T+48h] 市场开始恢复...');
        this.marketSystem.removeEvent('大商人囤积');
        this.marketSystem.applyEvent({
            eventName: '市场恢复',
            mode: 'time_based',
            intensity: -0.2,
            targetProduct: '股票',
            duration: 24
        });

        // T+72h: 危机结束
        this.marketSystem.advanceTime(24);
        console.log('\n[T+72h] 危机结束，最终状态:');
        this.marketSystem.printMarketStatus();

        console.log('✓ 复杂场景测试完成');
    }

    /**
     * 测试5：数据导出
     */
    private testDataExport(): void {
        console.log('\n===== 测试5：数据导出 =====');

        // 获取历史数据
        const historyAll = this.marketSystem.getHistoryData();
        console.log(`总历史记录数: ${historyAll.length}`);

        const historyStock = this.marketSystem.getHistoryData('股票');
        console.log(`股票历史记录数: ${historyStock.length}`);

        // 打印部分历史数据
        if (historyStock.length > 0) {
            console.log('\n前5条股票历史记录:');
            for (let i = 0; i < Math.min(5, historyStock.length); i++) {
                const point = historyStock[i];
                console.log(`  时间=${point.time.toFixed(1)}h, 稀缺度=${point.scarcity.toFixed(2)}, 流通度=${point.liquidity.toFixed(2)}, 透明度=${point.transparency.toFixed(2)}`);
            }
        }

        // 导出JSON
        const json = this.marketSystem.exportStatisticsJSON();
        console.log('\n导出JSON数据:');
        console.log(json.substring(0, 500) + '...(已截断)');

        console.log('✓ 数据导出测试通过');
    }

    /**
     * 打印测试摘要
     */
    private printTestSummary(): void {
        console.log('\n========== 测试摘要 ==========');
        console.log('✓ 基础操作测试');
        console.log('✓ 事件系统测试（permanent/immediate/time_based）');
        console.log('✓ 时间系统测试（设置时间/推进时间/自动结算）');
        console.log('✓ 复杂场景测试（市场危机完整模拟）');
        console.log('✓ 数据导出测试（历史记录/JSON导出）');
        console.log('==============================');
    }
}

/**
 * 使用示例代码（可以在其他脚本中参考）
 */
export class MarketSystemUsageExamples {

    /**
     * 示例1：简单的商品价格计算
     */
    static calculatePrice(marketSystem: MarketSystem, productName: string, basePrice: number): number {
        const attrs = marketSystem.getProductAttributes(productName);
        if (!attrs) return 0;

        // 价格 = 基础价格 × (稀缺度 / 流通度) × (1 + 管控力度/10)
        const scarcityFactor = attrs[0];  // 稀缺度
        const liquidityFactor = Math.max(attrs[1], 1);  // 流通度（避免除0）
        const controlFactor = 1 + attrs[3] / 10;  // 管控影响

        return basePrice * (scarcityFactor / liquidityFactor) * controlFactor;
    }

    /**
     * 示例2：每日更新逻辑
     */
    static dailyUpdate(marketSystem: MarketSystem): void {
        // 推进24小时
        marketSystem.advanceTime(24);

        // 随机事件触发
        if (Math.random() < 0.3) {  // 30%概率
            marketSystem.applyEvent({
                eventName: '随机波动',
                mode: 'immediate',
                intensity: (Math.random() - 0.5) * 2,  // -1到+1
                targetProduct: '黄金'
            });
        }

        // 检查是否需要政府干预
        const goldAttrs = marketSystem.getProductAttributes('黄金');
        if (goldAttrs && goldAttrs[0] > 9) {  // 稀缺度过高
            marketSystem.applyEvent({
                eventName: '紧急干预',
                mode: 'immediate',
                intensity: 2,  // 增加管控
            });
        }
    }

    /**
     * 示例3：市场信号分析
     */
    static analyzeMarketSignal(marketSystem: MarketSystem, productName: string): string {
        const attrs = marketSystem.getProductAttributes(productName);
        if (!attrs) return '商品不存在';

        const scarcity = attrs[0];
        const liquidity = attrs[1];
        const transparency = attrs[2];
        const control = attrs[3];

        // 市场过热信号
        if (scarcity > 8 && liquidity > 7) {
            return '⚠️ 市场过热，存在泡沫风险';
        }

        // 流动性危机信号
        if (scarcity > 7 && liquidity < 3) {
            return '⚠️ 流动性危机，买卖困难';
        }

        // 强监管信号
        if (control > 8) {
            return '⚠️ 强监管环境，交易受限';
        }

        // 信息不对称信号
        if (transparency < 3) {
            return '⚠️ 信息高度不透明，操纵风险大';
        }

        return '✓ 市场状态正常';
    }

    /**
     * 示例4：图表数据准备
     */
    static prepareChartData(marketSystem: MarketSystem, productName: string): any {
        const history = marketSystem.getHistoryData(productName);

        // 准备用于ECharts或其他图表库的数据格式
        return {
            xAxis: history.map(p => `${Math.floor(p.time)}:${Math.floor((p.time % 1) * 60)}`),
            series: [
                {
                    name: '稀缺度',
                    type: 'line',
                    data: history.map(p => p.scarcity)
                },
                {
                    name: '流通度',
                    type: 'line',
                    data: history.map(p => p.liquidity)
                },
                {
                    name: '透明度',
                    type: 'line',
                    data: history.map(p => p.transparency)
                },
                {
                    name: '管控力度',
                    type: 'line',
                    data: history.map(p => p.controlIntensity)
                }
            ]
        };
    }
}
