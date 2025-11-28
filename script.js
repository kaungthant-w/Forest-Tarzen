        // --- CONFIGURATION ---
        const CONFIG = {
            worldSize: 400,
            treeCount: 150,
            bushCount: 300,
            animalCount: 15, // Random animals
            gravity: 0.5,
            walkSpeed: 0.3,
            runSpeed: 0.6,
            climbSpeed: 0.2,
            jumpForce: 1.0 // Reduced slightly for better control
        };

        // --- SCENE SETUP ---
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x87CEEB); // Sky blue, will be fogged
        scene.fog = new THREE.FogExp2(0x052e05, 0.015); // Greenish fog

        const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
        const renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        document.body.appendChild(renderer.domElement);

        // --- LIGHTING ---
        const hemiLight = new THREE.HemisphereLight(0xddeeff, 0x0f2e0f, 0.4); // Sky/Ground color
        scene.add(hemiLight);

        const dirLight = new THREE.DirectionalLight(0xffffee, 0.8);
        dirLight.position.set(100, 200, 50);
        dirLight.castShadow = true;
        dirLight.shadow.mapSize.width = 2048;
        dirLight.shadow.mapSize.height = 2048;
        dirLight.shadow.camera.left = -100;
        dirLight.shadow.camera.right = 100;
        dirLight.shadow.camera.top = 100;
        dirLight.shadow.camera.bottom = -100;
        scene.add(dirLight);

        // God Rays (Fake visual effect)
        const rayGeo = new THREE.CylinderGeometry(10, 40, 200, 8, 1, true);
        const rayMat = new THREE.MeshBasicMaterial({
            color: 0xffffcc,
            transparent: true,
            opacity: 0.05,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });
        const godRay = new THREE.Mesh(rayGeo, rayMat);
        godRay.position.set(0, 50, 0);
        godRay.rotation.x = 0.2;
        scene.add(godRay);


        // --- TERRAIN ---
        const simplex = new SimplexNoise();
        const groundGeo = new THREE.PlaneGeometry(CONFIG.worldSize, CONFIG.worldSize, 64, 64);
        
        // Displace vertices for uneven terrain
        const posAttribute = groundGeo.attributes.position;
        for (let i = 0; i < posAttribute.count; i++) {
            const x = posAttribute.getX(i);
            const y = posAttribute.getY(i); // Actually Z in plane logic before rotation
            // Noise for height
            let z = simplex.noise2D(x * 0.01, y * 0.01) * 5;
            z += simplex.noise2D(x * 0.05, y * 0.05) * 1;
            posAttribute.setZ(i, z);
        }
        groundGeo.computeVertexNormals();

        const groundMat = new THREE.MeshLambertMaterial({ color: 0x1a4a1a }); // Dark grass
        const ground = new THREE.Mesh(groundGeo, groundMat);
        ground.rotation.x = -Math.PI / 2;
        ground.receiveShadow = true;
        scene.add(ground);

        // Helper to get terrain height at x, z
        function getTerrainHeight(x, z) {
            let h = simplex.noise2D(x * 0.01, -z * 0.01) * 5;
            h += simplex.noise2D(x * 0.05, -z * 0.05) * 1;
            return h;
        }

        // --- ASSETS GENERATION ---
        const obstacles = []; // Trees for collision/climbing
        
        function createTree(x, z, isClimbable) {
            const y = getTerrainHeight(x, z);
            const scale = isClimbable ? 2.5 : 1 + Math.random();
            
            const group = new THREE.Group();
            group.position.set(x, y, z);

            // Trunk
            const trunkHeight = 15 * scale;
            const trunkRadius = 0.5 * scale;
            const trunkGeo = new THREE.CylinderGeometry(trunkRadius * 0.7, trunkRadius, trunkHeight, 7);
            const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5c4033 }); // Brown
            const trunk = new THREE.Mesh(trunkGeo, trunkMat);
            trunk.position.y = trunkHeight / 2;
            trunk.castShadow = true;
            trunk.receiveShadow = true;
            group.add(trunk);

            // Foliage
            const leavesGeo = new THREE.DodecahedronGeometry(3 * scale);
            const leavesMat = new THREE.MeshToonMaterial({ color: 0x228b22 }); // Green
            const leaves = new THREE.Mesh(leavesGeo, leavesMat);
            leaves.position.y = trunkHeight;
            leaves.castShadow = true;
            group.add(leaves);

            // Branches (for climbable trees)
            if (isClimbable) {
                const branchGeo = new THREE.CylinderGeometry(0.2, 0.3, 6, 4);
                const branch1 = new THREE.Mesh(branchGeo, trunkMat);
                branch1.position.set(2, trunkHeight * 0.6, 0);
                branch1.rotation.z = Math.PI / 2.5;
                group.add(branch1);

                const branch2 = new THREE.Mesh(branchGeo, trunkMat);
                branch2.position.set(-1.5, trunkHeight * 0.8, 1);
                branch2.rotation.z = -Math.PI / 2.2;
                branch2.rotation.x = 0.5;
                group.add(branch2);

                // Vines
                const vineGeo = new THREE.CylinderGeometry(0.05, 0.05, 10);
                const vineMat = new THREE.MeshLambertMaterial({ color: 0x32CD32 });
                const vine = new THREE.Mesh(vineGeo, vineMat);
                vine.position.set(1.5, trunkHeight * 0.6 - 5, 0);
                group.add(vine);

                // Add to physics objects
                obstacles.push({
                    mesh: group,
                    position: new THREE.Vector3(x, y, z),
                    radius: trunkRadius,
                    height: trunkHeight,
                    type: 'tree'
                });
            }

            scene.add(group);
        }

        function createBush(x, z) {
            const y = getTerrainHeight(x, z);
            const geo = new THREE.DodecahedronGeometry(0.8 + Math.random());
            const mat = new THREE.MeshToonMaterial({ color: 0x006400 });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.set(x, y + 0.5, z);
            mesh.castShadow = true;
            scene.add(mesh);
        }

        // Generate Flora
        for (let i = 0; i < CONFIG.treeCount; i++) {
            const x = (Math.random() - 0.5) * CONFIG.worldSize;
            const z = (Math.random() - 0.5) * CONFIG.worldSize;
            // 20% chance of big climbable tree
            createTree(x, z, Math.random() < 0.2);
        }
        for (let i = 0; i < CONFIG.bushCount; i++) {
            createBush((Math.random() - 0.5) * CONFIG.worldSize, (Math.random() - 0.5) * CONFIG.worldSize);
        }

        // --- CHARACTERS ---
        
        // Reusable Geometry Helpers
        function createBox(w, h, d, color, x, y, z) {
            const geo = new THREE.BoxGeometry(w, h, d);
            const mat = new THREE.MeshToonMaterial({ color: color });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.set(x, y, z);
            mesh.castShadow = true;
            return mesh;
        }

        class Tarzan {
            constructor() {
                this.mesh = new THREE.Group();
                
                // Materials
                const skinMat = 0xffccaa;
                const hairMat = 0x111111;
                const clothMat = 0xff0000; // Cartoon style

                // Body
                this.torso = createBox(0.5, 0.7, 0.3, skinMat, 0, 1.3, 0);
                this.mesh.add(this.torso);

                // Head
                this.head = createBox(0.3, 0.35, 0.3, skinMat, 0, 1.85, 0);
                // Hair
                const hair = createBox(0.35, 0.3, 0.35, hairMat, 0, 1.95, -0.05);
                this.mesh.add(this.head);
                this.mesh.add(hair);

                // Loincloth
                const cloth = createBox(0.52, 0.3, 0.32, clothMat, 0, 0.9, 0);
                this.mesh.add(cloth);

                // Limbs (Pivoted)
                this.armL = new THREE.Group(); this.armL.position.set(-0.35, 1.6, 0);
                this.armL.add(createBox(0.15, 0.6, 0.15, skinMat, 0, -0.3, 0));
                this.mesh.add(this.armL);

                this.armR = new THREE.Group(); this.armR.position.set(0.35, 1.6, 0);
                this.armR.add(createBox(0.15, 0.6, 0.15, skinMat, 0, -0.3, 0));
                this.mesh.add(this.armR);

                this.legL = new THREE.Group(); this.legL.position.set(-0.15, 0.8, 0);
                this.legL.add(createBox(0.18, 0.7, 0.18, skinMat, 0, -0.35, 0));
                this.mesh.add(this.legL);

                this.legR = new THREE.Group(); this.legR.position.set(0.15, 0.8, 0);
                this.legR.add(createBox(0.18, 0.7, 0.18, skinMat, 0, -0.35, 0));
                this.mesh.add(this.legR);

                scene.add(this.mesh);

                // Physics/State
                this.position = new THREE.Vector3(0, 10, 0);
                this.velocity = new THREE.Vector3(0, 0, 0);
                this.state = 'idle'; // idle, run, jump, climb, attack
                this.health = 100;
                this.stamina = 100;
                this.rotation = 0;
                this.isGrounded = false;
                this.climbingTree = null; // Ref to the tree object
                this.animTime = 0;
                this.isDead = false;
                
                // Jump Logic
                this.jumpCount = 0;
                this.wasJumpPressed = false;
            }

            update(dt, input, cameraAngle) {
                if(this.isDead) return;

                this.animTime += dt * 10;

                // --- STATE LOGIC ---
                
                if (this.state === 'climb') {
                    this.handleClimbing(dt, input);
                } else {
                    this.handleLocomotion(dt, input, cameraAngle);
                }

                // Fall to death check
                if (this.position.y < -50) {
                    this.die();
                }

                // Attack Input
                if (input.attack && this.stamina > 10) {
                    this.state = 'attack';
                    this.stamina -= 20; // cost
                    // Attack logic (hit detection) handled in main loop
                    // Reset arm anim
                    this.armR.rotation.x = -Math.PI; // Raise arm
                    setTimeout(() => { if(!this.isDead) { this.state = 'idle'; this.armR.rotation.x = 0; } }, 300);
                }

                // Regen Stamina
                if (this.stamina < 100) this.stamina += 0.1;

                // --- ANIMATION ---
                this.animateModel();

                // Sync mesh
                this.mesh.position.copy(this.position);
                this.mesh.rotation.y = this.rotation;
            }

            die() {
                this.isDead = true;
                this.health = 0;
                document.getElementById('game-over').style.display = 'block';
                document.getElementById('health-bar').style.width = '0%';
                // Death anim (lay flat)
                this.mesh.rotation.x = -Math.PI/2;
                this.mesh.position.y = Math.max(this.position.y, -50); // Keep where they fell (or floor if combat death)
            }

            handleLocomotion(dt, input, cameraAngle) {
                // Check World Bounds for falling
                const halfWorld = CONFIG.worldSize / 2;
                const isOutOfBounds = Math.abs(this.position.x) > halfWorld || Math.abs(this.position.z) > halfWorld;

                // Gravity
                if (!this.isGrounded || isOutOfBounds) {
                    this.velocity.y -= CONFIG.gravity * dt * 50;
                }

                // Movement
                let speed = CONFIG.walkSpeed;
                let moveDir = new THREE.Vector3(0, 0, 0);

                if (input.up) moveDir.z -= 1;
                if (input.down) moveDir.z += 1;
                if (input.left) moveDir.x -= 1;
                if (input.right) moveDir.x += 1;

                if (moveDir.lengthSq() > 0) {
                    moveDir.normalize();
                    
                    // Rotate vector by camera angle
                    moveDir.applyAxisAngle(new THREE.Vector3(0, 1, 0), cameraAngle);
                    
                    this.velocity.x = moveDir.x * speed;
                    this.velocity.z = moveDir.z * speed;
                    
                    // Face direction
                    this.rotation = Math.atan2(moveDir.x, moveDir.z);
                    this.state = 'run';
                } else {
                    this.velocity.x = 0;
                    this.velocity.z = 0;
                    if(this.isGrounded && this.state !== 'attack') this.state = 'idle';
                }

                // Jump & Double Jump
                if (input.jump && !this.wasJumpPressed) {
                    if (this.isGrounded) {
                        this.velocity.y = CONFIG.jumpForce;
                        this.isGrounded = false;
                        this.jumpCount = 1;
                        this.stamina -= 10;
                    } else if (this.jumpCount < 2) {
                        // Double Jump
                        this.velocity.y = CONFIG.jumpForce;
                        this.jumpCount++;
                        this.stamina -= 10;
                    }
                }
                this.wasJumpPressed = input.jump;

                // Apply Velocity
                this.position.add(this.velocity.clone().multiplyScalar(dt * 50));

                // Ground Collision (Only if inside bounds)
                if (!isOutOfBounds) {
                    const groundH = getTerrainHeight(this.position.x, this.position.z);
                    if (this.position.y < groundH) {
                        this.position.y = groundH;
                        this.velocity.y = 0;
                        this.isGrounded = true;
                        this.jumpCount = 0; // Reset jumps
                    } else if (this.position.y > groundH + 0.2) {
                        this.isGrounded = false;
                    }
                } else {
                    this.isGrounded = false;
                }

                // Check Tree Climb Collision
                if (this.state !== 'climb' && input.up && !isOutOfBounds) { 
                    for (let tree of obstacles) {
                        const dist = new THREE.Vector3(this.position.x, 0, this.position.z).distanceTo(new THREE.Vector3(tree.position.x, 0, tree.position.z));
                        // Close enough and looking roughly at it? Simplified: just close enough
                        if (dist < tree.radius + 0.5 && this.position.y < tree.height) {
                            this.state = 'climb';
                            this.climbingTree = tree;
                            this.velocity.set(0,0,0);
                            this.jumpCount = 0;
                            break;
                        }
                    }
                }
            }

            handleClimbing(dt, input) {
                this.isGrounded = false;
                
                // Snap to tree surface
                const dirToTree = new THREE.Vector3().subVectors(this.climbingTree.position, this.position).setY(0).normalize();
                const targetPos = this.climbingTree.position.clone().sub(dirToTree.multiplyScalar(this.climbingTree.radius + 0.4));
                this.position.x = targetPos.x;
                this.position.z = targetPos.z;
                
                // Face tree
                this.rotation = Math.atan2(dirToTree.x, dirToTree.z);

                // Vertical Move
                if (input.up) {
                    this.position.y += CONFIG.climbSpeed;
                }
                if (input.down) {
                    this.position.y -= CONFIG.climbSpeed;
                }

                // Detach / Jump Off
                if (input.jump && !this.wasJumpPressed) {
                    this.state = 'jump';
                    this.velocity.y = 0.8;
                    // Jump away from tree
                    const jumpDir = dirToTree.multiplyScalar(-1); // Away
                    this.velocity.x = jumpDir.x * 0.5;
                    this.velocity.z = jumpDir.z * 0.5;
                    this.climbingTree = null;
                    this.jumpCount = 1; // Count as 1st jump
                }
                this.wasJumpPressed = input.jump;

                // Top of tree check
                if (this.position.y > this.climbingTree.height) {
                    // Stand on top
                    this.position.y = this.climbingTree.height + 0.1;
                    this.state = 'idle'; // Or run on branch logic
                    this.climbingTree = null;
                    this.isGrounded = true; // Treat top of tree as ground
                    this.jumpCount = 0;
                }
                // Bottom check
                const groundH = getTerrainHeight(this.position.x, this.position.z);
                if (this.position.y <= groundH) {
                    this.state = 'idle';
                    this.climbingTree = null;
                    this.isGrounded = true;
                    this.jumpCount = 0;
                }
            }

            animateModel() {
                // Reset limbs
                this.armL.rotation.x = 0;
                this.armR.rotation.x = 0;
                this.legL.rotation.x = 0;
                this.legR.rotation.x = 0;

                if (this.state === 'run') {
                    this.armL.rotation.x = Math.sin(this.animTime) * 0.8;
                    this.armR.rotation.x = Math.sin(this.animTime + Math.PI) * 0.8;
                    this.legL.rotation.x = Math.sin(this.animTime + Math.PI) * 0.8;
                    this.legR.rotation.x = Math.sin(this.animTime) * 0.8;
                } else if (this.state === 'climb') {
                    this.armL.rotation.x = -Math.PI / 1.5 + Math.sin(this.animTime) * 0.5;
                    this.armR.rotation.x = -Math.PI / 1.5 + Math.cos(this.animTime) * 0.5;
                    this.legL.rotation.x = -0.5 + Math.cos(this.animTime) * 0.5;
                    this.legR.rotation.x = -0.5 + Math.sin(this.animTime) * 0.5;
                } else if (!this.isGrounded) {
                    // JUMP ANIMATION
                    if (this.velocity.y > 0) {
                        // Rising / Jumping Up
                        this.armL.rotation.x = Math.PI; // Hands up!
                        this.armR.rotation.x = Math.PI;
                        this.legL.rotation.x = -0.5; // Knees bent
                        this.legR.rotation.x = -0.5;
                    } else {
                        // Falling
                        this.armL.rotation.x = Math.PI * 0.8; 
                        this.armR.rotation.x = Math.PI * 0.8;
                        this.legL.rotation.x = 0.2; // Legs loose
                        this.legR.rotation.x = 0.2;
                    }
                } else if (this.state === 'attack') {
                    this.armR.rotation.x = -Math.PI / 2 + Math.sin(this.animTime * 2) * 1;
                    this.torso.rotation.y = Math.sin(this.animTime * 2) * 0.5;
                }
            }
        }

        // --- ANIMAL CLASSES ---
        class Animal {
            constructor(type, color, scale) {
                this.mesh = new THREE.Group();
                this.type = type; // 'passive', 'aggressive', 'boss'
                
                // Simple blocky model construction
                // Body
                const bodyGeo = new THREE.BoxGeometry(1 * scale, 0.6 * scale, 1.5 * scale);
                const mat = new THREE.MeshToonMaterial({ color: color });
                this.body = new THREE.Mesh(bodyGeo, mat);
                this.body.position.y = 0.5 * scale;
                this.mesh.add(this.body);

                // Head
                const headGeo = new THREE.BoxGeometry(0.5 * scale, 0.5 * scale, 0.6 * scale);
                this.head = new THREE.Mesh(headGeo, mat);
                this.head.position.set(0, 0.8 * scale, 0.8 * scale);
                this.mesh.add(this.head);

                // Legs
                this.legs = [];
                const legGeo = new THREE.BoxGeometry(0.2 * scale, 0.6 * scale, 0.2 * scale);
                const legPos = [[-0.3,0.3,0.5], [0.3,0.3,0.5], [-0.3,0.3,-0.5], [0.3,0.3,-0.5]]; // relative to body center scaled
                for(let pos of legPos) {
                    const leg = new THREE.Mesh(legGeo, mat);
                    leg.position.set(pos[0]*scale, pos[1]*scale, pos[2]*scale); // Y adjusted manually
                    leg.position.y = 0.3 * scale; // Ground level roughly
                    this.mesh.add(leg);
                    this.legs.push(leg);
                }

                scene.add(this.mesh);

                // AI State
                this.position = new THREE.Vector3();
                this.rotation = Math.random() * Math.PI * 2;
                this.state = 'wander'; // wander, chase, flee
                this.speed = 0.05;
                this.health = type === 'boss' ? 500 : 30;
                this.changeDirTimer = 0;
                this.scale = scale;
                this.animOffset = Math.random() * 100;
                
                // Set random start pos
                this.position.x = (Math.random() - 0.5) * CONFIG.worldSize;
                this.position.z = (Math.random() - 0.5) * CONFIG.worldSize;
            }

            update(dt, playerPos) {
                this.changeDirTimer -= dt;
                const distToPlayer = this.position.distanceTo(playerPos);

                // AI Logic
                if (this.type === 'boss') { // LION
                    if (distToPlayer < 40) {
                        this.state = 'chase';
                        this.speed = 0.18; // Fast
                    } else {
                        this.state = 'wander';
                        this.speed = 0.05;
                    }
                } else if (this.type === 'aggressive') { // TIGER
                    if (distToPlayer < 20) {
                        this.state = 'chase';
                        this.speed = 0.15;
                    } else {
                        this.state = 'wander';
                    }
                } else { // PASSIVE (Horse, Elephant)
                    if (distToPlayer < 10) {
                        this.state = 'flee';
                        this.speed = 0.2; // Run away
                    } else {
                        this.state = 'wander';
                        this.speed = 0.03; // Slow grazing
                    }
                }

                // Movement Logic
                let moveDir = new THREE.Vector3(0,0,1);
                
                if (this.state === 'chase') {
                    moveDir.subVectors(playerPos, this.position).normalize();
                    this.rotation = Math.atan2(moveDir.x, moveDir.z);
                } else if (this.state === 'flee') {
                    moveDir.subVectors(this.position, playerPos).normalize();
                    this.rotation = Math.atan2(moveDir.x, moveDir.z);
                } else {
                    if (this.changeDirTimer <= 0) {
                        this.rotation = Math.random() * Math.PI * 2;
                        this.changeDirTimer = 3 + Math.random() * 5;
                    }
                    moveDir.set(Math.sin(this.rotation), 0, Math.cos(this.rotation));
                }

                // Apply Move
                this.position.add(moveDir.multiplyScalar(this.speed));
                
                // Terrain Height
                const h = getTerrainHeight(this.position.x, this.position.z);
                this.position.y = h;

                // Update Mesh
                this.mesh.position.copy(this.position);
                this.mesh.rotation.y = this.rotation;

                // Animation
                const time = Date.now() * 0.005 + this.animOffset;
                this.legs[0].rotation.x = Math.sin(time) * 0.5;
                this.legs[1].rotation.x = Math.cos(time) * 0.5;
                this.legs[2].rotation.x = Math.cos(time) * 0.5;
                this.legs[3].rotation.x = Math.sin(time) * 0.5;
            }
        }

        const animals = [];
        // Create Animals
        // Elephant (Grey, Big)
        for(let i=0; i<3; i++) animals.push(new Animal('passive', 0x888888, 2.5));
        // Horse (Brown, Medium)
        for(let i=0; i<5; i++) animals.push(new Animal('passive', 0x8B4513, 1.5));
        // Tiger (Orange, Aggressive)
        for(let i=0; i<4; i++) animals.push(new Animal('aggressive', 0xFF8C00, 1.2));
        // Lion (Golden, Boss)
        const lion = new Animal('boss', 0xFFD700, 1.8);
        animals.push(lion);

        // --- INITIALIZATION ---
        const tarzan = new Tarzan();
        
        // Camera Controls Variables
        let cameraAngle = 0;
        let cameraPitch = 0.3; // Looking down slightly
        const cameraDistance = 8;
        const cameraHeight = 4;

        // Input Handling
        const input = { up: false, down: false, left: false, right: false, jump: false, attack: false };
        
        window.addEventListener('keydown', (e) => {
            switch(e.code) {
                case 'KeyW': input.up = true; break;
                case 'KeyS': input.down = true; break;
                case 'KeyA': input.left = true; break;
                case 'KeyD': input.right = true; break;
                case 'Space': input.jump = true; break;
                case 'KeyF': input.attack = true; break;
            }
        });
        window.addEventListener('keyup', (e) => {
            switch(e.code) {
                case 'KeyW': input.up = false; break;
                case 'KeyS': input.down = false; break;
                case 'KeyA': input.left = false; break;
                case 'KeyD': input.right = false; break;
                case 'Space': input.jump = false; break;
                case 'KeyF': input.attack = false; break;
            }
        });
        window.addEventListener('mousedown', () => input.attack = true);
        window.addEventListener('mouseup', () => input.attack = false);
        
        // Desktop Mouse Move Camera (Rotate Y and Pitch X)
        window.addEventListener('mousemove', (e) => {
            if (e.buttons === 0) { 
               cameraAngle -= e.movementX * 0.005;
               cameraPitch += e.movementY * 0.005;
               // Clamp pitch
               cameraPitch = Math.max(-0.5, Math.min(Math.PI / 2 - 0.1, cameraPitch));
            }
        });

        // --- MOBILE INPUT LOGIC ---
        const joystickWrapper = document.getElementById('joystick-wrapper');
        const joystickStick = document.getElementById('joystick-stick');
        const btnJump = document.getElementById('btn-jump');
        const btnAttack = document.getElementById('btn-attack');
        
        let joyTouchId = null;
        let joyStartX = 0;
        let joyStartY = 0;
        
        // Joystick
        joystickWrapper.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const touch = e.changedTouches[0];
            joyTouchId = touch.identifier;
            joyStartX = touch.clientX;
            joyStartY = touch.clientY;
        }, {passive: false});

        joystickWrapper.addEventListener('touchmove', (e) => {
            e.preventDefault();
            for(let i=0; i<e.changedTouches.length; i++) {
                if(e.changedTouches[i].identifier === joyTouchId) {
                    const touch = e.changedTouches[i];
                    let dx = touch.clientX - joyStartX;
                    let dy = touch.clientY - joyStartY;
                    
                    // Cap distance
                    const maxDist = 35;
                    const dist = Math.sqrt(dx*dx + dy*dy);
                    if(dist > maxDist) {
                        const ratio = maxDist / dist;
                        dx *= ratio;
                        dy *= ratio;
                    }
                    
                    // Move Stick Visual
                    joystickStick.style.transform = `translate(${dx}px, ${dy}px)`;
                    
                    // Map to Input
                    const threshold = 10;
                    input.up = dy < -threshold;
                    input.down = dy > threshold;
                    input.left = dx < -threshold;
                    input.right = dx > threshold;
                }
            }
        }, {passive: false});

        const resetJoystick = () => {
            joyTouchId = null;
            joystickStick.style.transform = `translate(0px, 0px)`;
            input.up = false; input.down = false; input.left = false; input.right = false;
        };
        joystickWrapper.addEventListener('touchend', resetJoystick);
        joystickWrapper.addEventListener('touchcancel', resetJoystick);

        // Buttons
        btnJump.addEventListener('touchstart', (e) => { e.preventDefault(); input.jump = true; });
        btnJump.addEventListener('touchend', (e) => { e.preventDefault(); input.jump = false; });
        btnAttack.addEventListener('touchstart', (e) => { e.preventDefault(); input.attack = true; });
        btnAttack.addEventListener('touchend', (e) => { e.preventDefault(); input.attack = false; });

        // Camera Touch Swipe (Global)
        let lastCamTouchX = 0;
        let lastCamTouchY = 0;
        document.addEventListener('touchstart', (e) => {
            if(e.target.closest('.control-zone')) return;
            lastCamTouchX = e.touches[0].clientX;
            lastCamTouchY = e.touches[0].clientY;
        });
        document.addEventListener('touchmove', (e) => {
            if(e.target.closest('.control-zone')) return;
            const touchX = e.touches[0].clientX;
            const touchY = e.touches[0].clientY;
            
            const deltaX = touchX - lastCamTouchX;
            const deltaY = touchY - lastCamTouchY;
            
            lastCamTouchX = touchX;
            lastCamTouchY = touchY;
            
            cameraAngle -= deltaX * 0.005;
            cameraPitch += deltaY * 0.005;
            cameraPitch = Math.max(-0.5, Math.min(Math.PI / 2 - 0.1, cameraPitch));
        });


        // Minimap Setup
        const mapCanvas = document.getElementById('minimap');
        const mapCtx = mapCanvas.getContext('2d');
        mapCanvas.width = 150;
        mapCanvas.height = 150;

        function updateMinimap() {
            mapCtx.fillStyle = '#1a4a1a'; // BG
            mapCtx.fillRect(0,0,150,150);
            
            const range = 100; // View range
            const cx = 75;
            const cy = 75;
            
            // Draw Animals
            animals.forEach(a => {
                const dx = a.position.x - tarzan.position.x;
                const dz = a.position.z - tarzan.position.z;
                
                // Scale down coordinates
                const mx = cx + (dx / range) * 75;
                const my = cy + (dz / range) * 75;

                if (mx > 0 && mx < 150 && my > 0 && my < 150) {
                    mapCtx.fillStyle = a.type === 'boss' ? 'red' : (a.type === 'aggressive' ? 'orange' : 'white');
                    mapCtx.beginPath();
                    mapCtx.arc(mx, my, 3, 0, Math.PI*2);
                    mapCtx.fill();
                }
            });

            // Player Arrow (Cyan)
            mapCtx.save();
            mapCtx.translate(cx, cy);
            mapCtx.rotate(-tarzan.rotation); 
            
            mapCtx.fillStyle = 'cyan';
            mapCtx.beginPath();
            mapCtx.moveTo(0, -6); 
            mapCtx.lineTo(5, 5);
            mapCtx.lineTo(0, 3); 
            mapCtx.lineTo(-5, 5);
            mapCtx.closePath();
            mapCtx.fill();
            mapCtx.restore();
        }

        // --- GAME LOOP ---
        const clock = new THREE.Clock();

        function animate() {
            requestAnimationFrame(animate);
            
            const dt = clock.getDelta();

            // Update Tarzan
            tarzan.update(dt, input, cameraAngle);

            // Update Animals & Combat
            animals.forEach((a, index) => {
                a.update(dt, tarzan.position);
                
                const dist = tarzan.position.distanceTo(a.position);
                
                // Boss Logic
                if (a.type === 'boss') {
                    document.getElementById('boss-text').style.display = dist < 50 ? 'block' : 'none';
                    
                    if (dist < 3 && !tarzan.isDead) {
                        // Lion Attacks Tarzan
                        if (Math.random() < 0.05) {
                            tarzan.health -= 2; // Ouch
                            // Knockback?
                        }
                    }
                }

                // Tarzan Attacks Logic
                if (tarzan.state === 'attack' && dist < 4) {
                    // Hit animation effect?
                    a.health -= 5;
                    a.body.material.color.setHex(0xff0000); // Flash red
                    setTimeout(() => a.body.material.color.setHex(
                        a.type === 'boss' ? 0xFFD700 : 0xFF8C00
                    ), 100);

                    if (a.health <= 0) {
                        scene.remove(a.mesh);
                        animals.splice(index, 1); // Remove dead animal
                    }
                }
            });

            // Camera Follow with Pitch
            if(!tarzan.isDead) {
                // Use Spherical Coordinates based on cameraPitch
                // heightOffset varies with pitch (looking down moves camera up)
                // Horizontal radius also varies
                
                // We rotate around the player
                // Y (Height) = sin(pitch) * dist + offset
                // HorzDist = cos(pitch) * dist
                // X = sin(angle) * HorzDist
                // Z = cos(angle) * HorzDist
                
                const dist = cameraDistance;
                const pitch = cameraPitch;
                
                // Adjust target height: Look at head, but if pitch is high (looking down), look at feet?
                // Keep looking at center body
                const targetY = tarzan.position.y + 2;
                
                // Calculate Camera Position relative to target
                const yOffset = Math.sin(pitch) * dist;
                const hDist = Math.cos(pitch) * dist;
                
                const xOffset = Math.sin(cameraAngle) * hDist;
                const zOffset = Math.cos(cameraAngle) * hDist;
                
                const desiredCamPos = new THREE.Vector3(
                    tarzan.position.x - xOffset,
                    targetY + yOffset,
                    tarzan.position.z - zOffset
                );
                
                camera.position.lerp(desiredCamPos, 0.1);
                camera.lookAt(tarzan.position.x, targetY, tarzan.position.z);
                
            } else {
                // Death camera (look down from above)
                camera.position.lerp(new THREE.Vector3(tarzan.position.x, tarzan.position.y + 10, tarzan.position.z), 0.05);
                camera.lookAt(tarzan.position);
            }

            // UI Updates
            document.getElementById('health-bar').style.width = tarzan.health + '%';
            document.getElementById('stamina-bar').style.width = tarzan.stamina + '%';
            updateMinimap();

            if (document.getElementById('loading')) document.getElementById('loading').remove();

            renderer.render(scene, camera);
        }

        animate();

        // Resize handler
        window.addEventListener('resize', () => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        });
