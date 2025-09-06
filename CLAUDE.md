# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

### Running the Game
```bash
# Start local HTTP server (required due to CORS restrictions)
python -m http.server 8000

# Then access game at:
# http://localhost:8000
```

### Testing
- Use `test.html` for simplified testing and debugging player mechanics
- Main game accessible via `index.html`
- Browser developer console (F12) provides extensive debug logging

## Architecture Overview

### Core Game Flow
The game follows a Phaser.js scene-based architecture:
1. **MenuScene** → loads assets and creates textures
2. **GameScene** → main gameplay loop with infinite runner mechanics
3. Scene transitions managed via HTML UI overlay system

### Key Systems Integration

#### Game State Management
- **ParkourGame** (main.js) serves as the central coordinator
- Manages global game data via localStorage persistence
- Handles cross-scene communication through Phaser events (`score-update`, `coin-collected`, `game-over`)

#### Player System Architecture
- **Player** class extends Phaser.Physics.Arcade.Sprite
- Complex state machine for movement abilities (running, jumping, sliding, dashing, wall-running)
- Physics body configuration must happen AFTER adding to scene (see GameScene.createPlayer())

#### Asset Creation Strategy
- No external image files - all textures generated procedurally using HTML5 Canvas
- **MenuScene** creates base textures via `createSimpleAssets()`
- **GameScene** creates additional textures via `createTextures()` using Phaser Graphics API
- This approach avoids CORS issues and ensures immediate availability

#### UI System Design
- Hybrid approach: Phaser scenes + HTML overlay
- Game rendering handled by Phaser canvas
- UI elements (menus, HUDs, shops) managed via HTML/CSS in `#ui-overlay`
- Global functions in `index.html` bridge HTML UI → Phaser scene communication

### Critical Implementation Details

#### Texture Loading Timing
- Assets must be loaded in MenuScene before GameScene starts
- GameScene creates additional runtime textures in `create()` before player initialization
- Player constructor should NOT call physics setup - use separate `initializePhysics()` method

#### Scene Lifecycle
- Avoid auto-starting GameScene from MenuScene - wait for user interaction
- Proper restart requires cleaning up EffectSystem and resetting physics state
- Tutorial system integrates with GameScene lifecycle via scene pause/resume

#### Storage Architecture
- LocalStorage keys: `parkour-highscore`, `parkour-coins`, `parkour-upgrades`, `parkour-skin`, `parkour-tutorial-completed`
- Upgrade system uses multiplier-based progression (not absolute values)
- Skin system tracks both unlocked state and current selection

### System Dependencies

#### Critical Loading Order
```javascript
// index.html script order matters:
1. Phaser.js CDN
2. Player.js (base class)
3. GameScene.js, MenuScene.js (scenes)
4. EffectSystem.js, TutorialSystem.js, UpgradeSystem.js, AudioSystem.js (systems)
5. main.js (coordinator)
```

#### Audio System Integration
- **AudioSystem** uses Web Audio API for procedural sound generation
- Requires user interaction to initialize due to browser autoplay policies
- Handles both background music and sound effects with separate gain nodes
- Audio initialization happens on first user interaction (click, keydown, touchstart)

#### Cross-System Communication
- **EffectSystem** → **Player**: Method calls for visual effects
- **Player** → **GameScene**: Physics collision events
- **GameScene** ↔ **HTML UI**: Global event emission/handling
- **TutorialSystem** → **GameScene**: Physics pause/resume for tutorial mode

### Performance Considerations
- Infinite world generation requires active cleanup of off-screen objects
- Particle effects must be manually destroyed to prevent memory leaks
- Camera following with deadzone prevents performance issues during rapid movement

### Common Gotchas
- Player physics body available only after `add.existing()` and `physics.add.existing()`
- Scene restart requires explicit cleanup of custom systems (EffectSystem)
- Tutorial system must handle game state pause/resume correctly
- Skin changes require texture regeneration or player sprite updates
- Audio context must be resumed after user interaction - browser security requirement
- Global constants are exposed via `window.GameConstants` for cross-file access
- Game data persistence relies on localStorage with specific key naming patterns