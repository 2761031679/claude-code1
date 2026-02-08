# 市场系统 (MarketSystem) 使用文档

## 概述

MarketSystem 是一个用于模拟市场动态的 Cocos Creator 3.8.8 组件，实现了商品在市场中的三维属性（稀缺度、流通度、透明度）以及市场管控力度的动态变化。

## 核心特性

- ✅ **三维商品属性管理**：稀缺度(1-10)、流通度(0-10)、透明度(1-10)
- ✅ **动态管控力度**：市场管控力度(1-10)可实时调整
- ✅ **事件系统**：支持永久生效、立即执行、随时间变动三种事件模式
- ✅ **时间系统**：24小时制，每半小时自动结算
- ✅ **历史记录**：记录所有商品的属性变化，可导出统计数据
- ✅ **实时UI显示**：测试功能可在属性检查器中直接查看商品状态

---

## 安装与配置

### 1. 节点结构

在 Cocos Creator 场景中创建以下节点结构：

```
ShiChang (空节点)
├── MarketSystem.ts (挂载脚本)
├── PropertyNameLayout (Layout节点) [UUID: 24lYV7AeBNmJa2+M0DdmwK]
│   └── PropertyNameText (RichText子节点) [UUID: 3fww30MvlGc4CVj1BxbfET]
└── PropertyValueLayout (Layout节点) [UUID: 78glADqFlHkp3ULg5eIhNP]
    └── PropertyValueText (RichText子节点) [UUID: a97KT4CIJGT4zFthBoj2tS]
```

### 2. 属性配置

在属性检查器中配置以下引用：

- **propertyNameLayout**: 拖入 PropertyNameLayout 节点
- **propertyValueLayout**: 拖入 PropertyValueLayout 节点
- **propertyNameText**: 拖入 PropertyNameText (RichText) 节点
- **propertyValueText**: 拖入 PropertyValueText (RichText) 节点
- **testProductNames**: 填入测试商品名（多个用逗号分隔，如 "黄金,比特币,茅台酒"）

---

## API 文档

### 商品管理

#### `addProduct(productName, scarcity?, liquidity?, transparency?)`

添加商品到市场。

**参数：**
- `productName` (string): 商品名称
- `scarcity` (number, 可选): 初始稀缺度 (1-10，默认5)
- `liquidity` (number, 可选): 初始流通度 (0-10，默认5)
- `transparency` (number, 可选): 初始透明度 (1-10，默认5)

**示例：**
```typescript
marketSystem.addProduct('黄金', 7, 8, 6);
marketSystem.addProduct('比特币'); // 使用默认值
```

#### `removeProduct(productName)`

移除商品。

**参数：**
- `productName` (string): 商品名称

#### `getProductAttributes(productName)`

获取商品的完整属性。

**返回：** `[稀缺度, 流通度, 透明度, 管控力度]` 数组，如果商品不存在返回 `null`

**示例：**
```typescript
const attrs = marketSystem.getProductAttributes('黄金');
console.log(`稀缺度: ${attrs[0]}, 流通度: ${attrs[1]}, 透明度: ${attrs[2]}, 管控: ${attrs[3]}`);
```

#### `getAllProducts()`

获取所有商品名称列表。

**返回：** `string[]`

---

### 事件系统

#### `applyEvent(event)`

应用外部事件到市场。

**参数：**
```typescript
interface MarketEvent {
    eventName: string;           // 事件名称
    mode: 'permanent' | 'immediate' | 'time_based';  // 事件模式
    intensity: number;           // 事件力度
    targetProduct?: string;      // 受影响的商品名（可选，不填则影响管控力度）
    startTime?: number;          // 事件开始时间（自动设置）
    duration?: number;           // 事件持续时间（小时，仅time_based需要）
}
```

**事件模式说明：**

1. **permanent（永久生效）**
   - `intensity` 作为乘数永久影响计算
   - 示例：`intensity: 1.2` 表示属性增强20%
   - 用途：长期政策、市场结构性变化

2. **immediate（立即执行）**
   - `intensity` 作为增量立即修改属性值
   - 示例：`intensity: 2` 表示属性增加2点，`-1.5` 表示减少1.5点
   - 用途：突发事件、一次性冲击

3. **time_based（随时间变动）**
   - `intensity` 为每小时变动幅度
   - 示例：`intensity: 0.5` 表示每小时增加0.5点
   - 必须指定 `duration`（持续时间，单位：小时）
   - 用途：渐进式变化、季节性影响

**示例：**

```typescript
// 示例1：永久生效 - 大商人囤积导致稀缺度持续放大20%
marketSystem.applyEvent({
    eventName: '大商人囤积黄金',
    mode: 'permanent',
    intensity: 1.2,  // 乘数，表示增强20%
    targetProduct: '黄金'
});

// 示例2：立即执行 - 政策突然收紧，管控力度立刻+3
marketSystem.applyEvent({
    eventName: '紧急政策',
    mode: 'immediate',
    intensity: 3,  // 增量
    // 不填targetProduct表示影响管控力度
});

// 示例3：随时间变动 - 节日期间需求增加，稀缺度每小时+0.3，持续72小时
marketSystem.applyEvent({
    eventName: '春节效应',
    mode: 'time_based',
    intensity: 0.3,  // 每小时增量
    targetProduct: '茅台酒',
    duration: 72  // 持续72小时
});

// 示例4：立即执行 - 供应链恢复，稀缺度立即-2
marketSystem.applyEvent({
    eventName: '供应恢复',
    mode: 'immediate',
    intensity: -2,  // 负值表示减少
    targetProduct: 'iPhone'
});
```

#### `removeEvent(eventName)`

移除指定事件。

**参数：**
- `eventName` (string): 事件名称

---

### 时间系统

#### `setTime(hours)`

设置当前时间，自动触发跨越的半小时结算。

**参数：**
- `hours` (number): 时间（24小时制，可以是小数，如 13.5 表示 13:30）

**示例：**
```typescript
marketSystem.setTime(9.0);   // 设置为09:00
marketSystem.setTime(14.5);  // 设置为14:30，会触发结算
```

#### `advanceTime(deltaHours)`

推进时间指定小时数。

**参数：**
- `deltaHours` (number): 增加的小时数

**示例：**
```typescript
marketSystem.advanceTime(1);    // 推进1小时
marketSystem.advanceTime(0.5);  // 推进半小时
```

---

### 管控力度

#### `getControlIntensity()`

获取当前管控力度。

**返回：** `number` (1-10)

#### `setControlIntensity(value)`

设置管控力度。

**参数：**
- `value` (number): 管控力度 (1-10)

**示例：**
```typescript
marketSystem.setControlIntensity(8);  // 高强度管控
```

---

### 数据统计与导出

#### `getHistoryData(productName?)`

获取历史数据（用于绘制图表）。

**参数：**
- `productName` (string, 可选): 商品名称，不填则返回所有商品数据

**返回：**
```typescript
interface HistoryDataPoint {
    time: number;               // 时间（小时）
    productName: string;        // 商品名称
    scarcity: number;           // 稀缺度
    liquidity: number;          // 流通度
    transparency: number;       // 透明度
    controlIntensity: number;   // 管控力度
}
```

**图表绘制方法：**
1. 调用 `getHistoryData('黄金')` 获取特定商品数据
2. X轴：`dataPoint.time`（时间）
3. Y轴：创建4条线
   - 线1：`dataPoint.scarcity`（稀缺度）
   - 线2：`dataPoint.liquidity`（流通度）
   - 线3：`dataPoint.transparency`（透明度）
   - 线4：`dataPoint.controlIntensity`（管控力度）

**示例：**
```typescript
// 获取黄金的历史数据
const goldHistory = marketSystem.getHistoryData('黄金');

// 绘制图表（伪代码）
for (const point of goldHistory) {
    chart.addPoint(point.time, point.scarcity, '稀缺度');
    chart.addPoint(point.time, point.liquidity, '流通度');
    chart.addPoint(point.time, point.transparency, '透明度');
    chart.addPoint(point.time, point.controlIntensity, '管控力度');
}
```

#### `exportStatisticsJSON()`

导出完整统计数据为JSON格式。

**返回：** `string` (JSON格式)

**示例：**
```typescript
const json = marketSystem.exportStatisticsJSON();
console.log(json);
// 或保存到文件
```

#### `clearHistory()`

清空历史数据。

---

### UI测试功能

#### `updateTestDisplay()`

更新测试UI显示。

**使用方法：**
1. 在属性检查器中填入 `testProductNames`（如 "黄金,比特币"）
2. 在代码中调用 `marketSystem.updateTestDisplay()`
3. 属性名和属性值会自动显示在对应的 RichText 节点中

**示例：**
```typescript
// 在update或按钮点击时调用
this.marketSystem.updateTestDisplay();
```

---

## 完整使用示例

### 示例1：基础商品管理

```typescript
import { MarketSystem } from './MarketSystem';

// 获取组件引用
const market = this.getComponent(MarketSystem);

// 添加商品
market.addProduct('黄金', 7, 8, 6);
market.addProduct('比特币', 6, 9, 7);

// 查询商品属性
const goldAttrs = market.getProductAttributes('黄金');
console.log(`黄金 - 稀缺度:${goldAttrs[0]}, 流通度:${goldAttrs[1]}, 透明度:${goldAttrs[2]}`);

// 移除商品
market.removeProduct('比特币');
```

### 示例2：事件驱动的市场变化

```typescript
// 场景：大商人开始囤积黄金
market.applyEvent({
    eventName: '大商人囤积',
    mode: 'permanent',
    intensity: 1.3,  // 稀缺度增强30%
    targetProduct: '黄金'
});

// 场景：政府突然加强管控
market.applyEvent({
    eventName: '监管风暴',
    mode: 'immediate',
    intensity: 3,  // 管控力度+3
    // 不填targetProduct表示影响管控力度
});

// 场景：节日期间需求激增
market.applyEvent({
    eventName: '春节效应',
    mode: 'time_based',
    intensity: 0.5,  // 每小时稀缺度+0.5
    targetProduct: '茅台酒',
    duration: 72  // 持续3天
});

// 推进时间观察变化
market.advanceTime(24);  // 推进24小时（触发48次结算）
market.printMarketStatus();  // 打印当前状态
```

### 示例3：时间系统与结算

```typescript
// 设置初始时间为早上9点
market.setTime(9.0);

// 模拟一天的市场变化
for (let hour = 0; hour < 24; hour += 0.5) {
    market.advanceTime(0.5);  // 每次推进半小时

    // 每次结算后获取数据
    const goldAttrs = market.getProductAttributes('黄金');
    console.log(`${hour}小时后 - 黄金稀缺度: ${goldAttrs[0]}`);
}

// 获取历史数据
const history = market.getHistoryData('黄金');
console.log(`记录了 ${history.length} 个数据点`);
```

### 示例4：复杂市场模拟

```typescript
// 初始化市场
market.addProduct('黄金', 5, 7, 6);
market.setControlIntensity(5);

// 事件序列：模拟市场危机
// T+0h: 大商人开始囤积
market.applyEvent({
    eventName: '大商人囤积',
    mode: 'permanent',
    intensity: 1.5,
    targetProduct: '黄金'
});

// T+12h: 散户恐慌
market.advanceTime(12);
market.applyEvent({
    eventName: '散户恐慌',
    mode: 'immediate',
    intensity: 2,
    targetProduct: '黄金'
});

// T+24h: 政府干预
market.advanceTime(12);
market.applyEvent({
    eventName: '政府干预',
    mode: 'immediate',
    intensity: 4,  // 管控力度+4
});

// T+48h: 市场逐渐恢复
market.advanceTime(24);
market.applyEvent({
    eventName: '市场恢复',
    mode: 'time_based',
    intensity: -0.2,  // 每小时稀缺度-0.2
    targetProduct: '黄金',
    duration: 48
});

// 继续推进并观察
market.advanceTime(48);
market.printMarketStatus();

// 导出数据
const json = market.exportStatisticsJSON();
console.log(json);
```

### 示例5：外部脚本调用

```typescript
// 在其他脚本中调用市场系统

import { MarketSystem } from './MarketSystem';

export class GameController extends Component {

    @property(MarketSystem)
    marketSystem: MarketSystem = null!;

    onPlayerAction() {
        // 玩家购买大量商品，影响流通度
        const event = {
            eventName: '玩家抢购',
            mode: 'immediate' as const,
            intensity: 1.5,
            targetProduct: '茅台酒'
        };
        this.marketSystem.applyEvent(event);
    }

    onDailyUpdate() {
        // 每天推进时间
        this.marketSystem.advanceTime(24);

        // 获取所有商品状态
        const products = this.marketSystem.getAllProducts();
        for (const name of products) {
            const attrs = this.marketSystem.getProductAttributes(name);
            // 处理商品价格等逻辑...
        }
    }
}
```

---

## 默认值说明

### 属性范围
- **稀缺度**: 1-10（10最稀缺）
- **流通度**: 0-10（10最流通，0表示禁止售卖）
- **透明度**: 1-10（10最不透明/保密性最好）
- **管控力度**: 1-10（10管控最严）

### 影响因子默认值

**稀缺度影响因子：**
- 大商人囤积：1.0（无影响）
- 供给策略：1.0
- 恐慌情绪：1.0
- 自然损耗：0.995（每半小时衰减0.5%）

**流通度影响因子：**
- 平台基础设施：1.0
- 标准化程度：1.0
- 参与者活跃度：1.0
- 法规限制：1.0

**透明度影响因子：**
- 强制披露：1.0
- 信息操纵：1.0
- 验证技术：1.0
- 信息甄别能力：1.0

**注意**：这些默认值可通过事件系统动态调整。

---

## 结算机制

### 半小时结算流程

每当时间跨越半小时边界（如从9:25到9:30），自动执行：

1. **应用time_based事件**：每半小时变动 = 事件intensity × 0.5
2. **应用permanent事件**：所有永久事件的intensity相乘
3. **应用自然衰减**：稀缺度 × 0.995
4. **属性范围限制**：确保所有属性在合法范围内
5. **记录历史数据**：保存当前时刻的所有属性

### 结算触发条件

- 调用 `setTime()` 跨越半小时边界
- 调用 `advanceTime()` 跨越半小时边界
- 示例：从9:25推进到9:35会触发1次结算（9:30）

---

## 注意事项

1. **属性范围**：所有属性会自动限制在合法范围内，超出部分会被截断
2. **事件持续时间**：time_based事件到期后会自动失效（但不会从列表中移除，可手动调用removeEvent）
3. **性能优化**：如果历史数据过多，建议定期调用 `clearHistory()` 清理
4. **UI更新**：`updateTestDisplay()` 不会自动调用，需要手动触发或在update中调用
5. **时间倒退**：系统不支持时间倒退，设置的时间必须大于等于当前时间

---

## 常见问题

**Q: 如何模拟价格波动？**

A: 商品价格可以基于属性计算：
```typescript
const attrs = market.getProductAttributes('黄金');
const basePrice = 100;
const price = basePrice * attrs[0] / attrs[1];  // 稀缺度/流通度
```

**Q: 如何停止一个time_based事件？**

A: 调用 `removeEvent(eventName)` 即可立即停止事件。

**Q: 历史数据占用内存过多怎么办？**

A: 定期调用 `clearHistory()` 清空历史数据，或导出后清空。

**Q: 如何实现更复杂的影响因子？**

A: 使用多个事件组合：
```typescript
// 复杂影响：大商人囤积(permanent) + 散户恐慌(immediate)
market.applyEvent({eventName: '囤积', mode: 'permanent', intensity: 1.3, targetProduct: '黄金'});
market.applyEvent({eventName: '恐慌', mode: 'immediate', intensity: 2, targetProduct: '黄金'});
```

---

## 版本信息

- **引擎**: Cocos Creator 3.8.8
- **语言**: TypeScript
- **版本**: 1.0.0

---

## 联系与支持

如有问题或建议，请参考代码注释或联系开发团队。
