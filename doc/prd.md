# 《谁是卧底》H5 小游戏  
## PRD V1.1（玩法增强版）

---

## 一、版本说明

### 1.1 版本目标
在 V1.0 基础上，增强玩法自由度与可玩性，同时保持：
- 纯前端（无后端）
- 线下聚会友好
- 公平、不可预测

本版本新增：
- 卧底人数可配置（1–3）
- 词库分类玩法
- 单局词组不重复
- 白板角色（概率可控）
- 明确的角色 & 词分配算法

---

## 二、玩法规则定义（V1.1）

### 2.1 可配置参数

| 参数     | 范围                | 说明                          |
| -------- | ------------------- | ----------------------------- |
| 玩家人数 | 3–12                | 必选                          |
| 卧底人数 | 1–3                 | 必选                          |
| 词库类型 | 单选                | 大杂烩 / 电影 / 人物 / 食物等 |
| 白板概率 | 0 / 10% / 20% / 50% | 可选                          |

---

### 2.2 角色定义

| 角色 | 标识         | 说明               |
| ---- | ------------ | ------------------ |
| 平民 | `normal`     | 拿到平民词         |
| 卧底 | `undercover` | 拿到卧底词         |
| 白板 | `whiteboard` | **无词语**，需伪装 |

> ⚠️ 白板是「角色」，不是「词语」

---

### 2.3 白板规则（重要）

1. 白板是否出现由 **单局概率** 决定  
2. 每局最多 **1 名白板**
3. 玩家人数 < 5 时，**禁止生成白板**
4. 白板不替换卧底
5. 白板从平民名额中扣减

---

### 2.4 参数合法性校验

在生成游戏前，必须满足：

玩家人数 ≥ 平民 + 卧底 + 白板
 卧底人数 ≥ 1
 平民人数 ≥ 1



不满足则禁止开始游戏，并提示用户调整配置。



### 2.5 线下投票,手动查看(重点逻辑)

选好参数,点击开始游戏->第一个玩家页面->点击查看->展示词语->点击确认->第二个玩家页面--------->最后一个点击确认-->返回这局游戏总页面:有玩家列表,每个玩家有查看和忘词按钮

查看按钮就是投票,只能查看是否是卧底还是平民,如果是卧底就游戏结束,如果是平民,判断场上平民数和卧底数一比一则卧底胜利游戏结束,统计只统计未被查看的,如果查看了是平民,平民出局,显示平民

忘词按钮就是重新查看词,看完返回列表

---

## 三、词库设计

### 3.1 词组数据结构

```json
{
  "id": "movie_001",
  "category": "movie",
  "normal": "泰坦尼克号",
  "undercover": "阿凡达",
  "difficulty": 2
}
```

### 3.2 分类规则

- `category` 用于玩法筛选
- `大杂烩` = 所有分类随机
- 每局仅使用 **一组词**

### 3.3 词组不重复策略

- **单局内**：绝对不重复
- **跨局**（前端本地）：
  - 使用 `localStorage` 记录最近使用的词组 ID
  - 优先排除已使用词组
  - 若词库耗尽，允许重复

```
usedWordIds = ["movie_001", "food_003"]
```





## 四、核心流程

```
用户选择参数
↓
系统校验合法性
↓
随机选择词组（符合分类 & 未重复）
↓
生成角色列表（卧底 / 平民 / 白板）
↓
打乱角色顺序
↓
分配角色与词语
↓
玩家轮流查看
```

------

## 五、数据模型设计

```
gameState = {
  config: {
    playerCount: number,
    undercoverCount: number,
    whiteboardRate: number,
    category: string
  },
  wordPair: {
    id: string,
    normal: string,
    undercover: string
  },
  players: [
    {
      id: number,
      role: "normal" | "undercover" | "whiteboard",
      word: string | null,
      viewed: boolean
    }
  ]
}
```

------

## 六、角色 & 词分配核心算法

> 以下代码为 **V1.1 标准实现**，可直接用于项目。

------

### 6.1 洗牌工具函数

```
function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[array[i], array[j]] = [array[j], array[i]]
  }
  return array
}
```

------

### 6.2 是否生成白板

```
function shouldAddWhiteboard(playerCount, rate) {
  if (playerCount < 5) return false
  return Math.random() < rate
}
```

------

### 6.3 生成角色列表（核心逻辑）

```
function generateRoles(playerCount, undercoverCount, whiteboardRate) {
  const roles = []

  const hasWhiteboard = shouldAddWhiteboard(playerCount, whiteboardRate)
  const whiteboardCount = hasWhiteboard ? 1 : 0

  const normalCount =
    playerCount - undercoverCount - whiteboardCount

  if (normalCount < 1) {
    throw new Error("非法配置：平民人数不足")
  }

  roles.push(...Array(undercoverCount).fill("undercover"))
  roles.push(...Array(normalCount).fill("normal"))

  if (hasWhiteboard) {
    roles.push("whiteboard")
  }

  return shuffle(roles)
}
```

------

### 6.4 分配词语给玩家

```
function assignPlayers(roles, wordPair) {
  return roles.map((role, index) => {
    let word = null

    if (role === "normal") {
      word = wordPair.normal
    } else if (role === "undercover") {
      word = wordPair.undercover
    }

    return {
      id: index + 1,
      role,
      word,
      viewed: false
    }
  })
}
```

------

### 6.5 游戏初始化入口函数

```
function initGame(config, wordPair) {
  const roles = generateRoles(
    config.playerCount,
    config.undercoverCount,
    config.whiteboardRate
  )

  const players = assignPlayers(roles, wordPair)

  return {
    config,
    wordPair,
    players
  }
}
```

------

## 七、设计合理性说明

### 7.1 公平性

- 角色先行，词语后置
- 每局完全随机
- 不存在“固定卧底”

### 7.2 可扩展性

- 白板是角色层扩展
- 词库与玩法解耦
- 可平滑升级到多设备 / 小程序

### 7.3 好玩性

- 白板引入信息噪音
- 概率机制避免套路化

------

## 八、V1.1 明确不做的内容

- ❌ 自动投票
- ❌ AI 裁判
- ❌ 多白板
- ❌ 在线同步

以上内容预留至 V2。

------

## 九、总结

本 PRD V1.1 定义了一套：

- 可落地
- 可复玩
- 可扩展
- 不依赖后端

的《谁是卧底》H5 标准实现方案，适合作为长期演进的核心版本。

