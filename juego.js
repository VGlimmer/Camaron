class Juego extends Phaser.Scene {
    constructor() {
        super("Juego");
    }

    create() {
        // ---------------- PANTALLA ----------------
        this.ancho = this.scale.width;
        this.alto = this.scale.height;

        // ---------------- FONDO ----------------
        const imgWidth = 400;
        const imgHeight = 600;

        // Escalado para evitar repeticiones
        const baseScale = Math.max(this.ancho / imgWidth, this.alto / imgHeight);
        const extraZoom = 1.05; // le doy un poco de zoom para evitar bordes repetidos
        const finalScale = baseScale * extraZoom;

        const bgW = Math.round(imgWidth * finalScale);
        const bgH = Math.round(imgHeight * finalScale);

        // coloco la imagen centrada horizontal y pegada abajo (origin 0.5,1)
        this.add.image(this.ancho / 2, this.alto, "fondo")
            .setOrigin(0.5, 1)
            .setDisplaySize(bgW, bgH)
            .setDepth(-1);

        // ---------------- PAJARO (Camaron)----------------
        this.bird = this.physics.add.sprite(100, this.alto / 2, "shrimp")
            .setScale(1);
        this.bird.body.gravity.y = 900;
        this.bird.body.setSize(this.bird.width * 0.6, this.bird.height * 0.6);

        // ---------------- GRUPOS ----------------
        this.pipes = this.physics.add.group();
        this.collectibles = this.physics.add.group();

        // ---------------- PUNTOS Y PERLAS ----------------
        this.puntos = 0;
        this.perlas = 0;
        this.textoPuntos = this.add.text(20, 20, "Puntos: 0", {
            fontSize: "32px",
            fill: "#ffffff",
            fontStyle: "bold",
            stroke: "#000000",
            strokeThickness: 4
        });
        this.textoPerlas = this.add.text(20, 60, "Perlas: 0", {
            fontSize: "28px",
            fill: "#ffd700",
            fontStyle: "bold",
            stroke: "#000000",
            strokeThickness: 4
        });

        // ---------------- CONTROL ----------------
        this.input.on("pointerdown", this.saltar, this);
        this.input.keyboard.on("keydown-SPACE", this.saltar, this);

        // ---------------- VELOCIDAD CONTROLADA ----------------
        this.baseSpeed = -180;        // velocidad inicial
        this.speedVariance = 10;      // variación pequeña por spawn
        this.minSpeed = -700;         // tope máximo
        this.speedIncreaseStep = -40; // Dicta la velocidad que aumentara
        this.lastSpeedIncreaseAt = 0; // para evitar múltiples aumentos 

        // ---------------- GENERADOR DE TUBOS ----------------
        this.time.addEvent({
            delay: 1400,
            callback: this.crearTubos,
            callbackScope: this,
            loop: true
        });

        // ---------------- COLISION Y OVERLAP ----------------
        this.physics.add.collider(this.bird, this.pipes, this.gameOver, null, this);
        this.physics.add.overlap(this.bird, this.collectibles, this.recogerPerla, null, this);

        // ---------------- DEBUG HITBOX (activado) ----------------
        this.debugGraphics = this.add.graphics();
        this._drawDebugBodies = false;

        // ---------------- TINTS AUTORIZADOS PARA LOS PIPES ----------------
        this._pipePalette = [
            0xff4d4d, // rojo claro
            0xff8a65, // naranja suave
            0xffd166, // amarillo arena
            0x9ad3bc, // verde agua
            0x7fb3ff, // azul claro
            0xd291ff  // lila suave
        ];

        // función para elegir un tint aleatorio de la paleta
        this._pickPipeTint = () => {
            return this._pipePalette[Phaser.Math.Between(0, this._pipePalette.length - 1)];
        };
    }

    update() {
        this.verificarCaida();
        this.verificarPuntos();

        // dibujar hitboxes 
        if (this._drawDebugBodies) {
            this.debugGraphics.clear();

            // tubos (verde)
            this.pipes.getChildren().forEach(p => {
                const b = p.body;
                if (b) {
                    this.debugGraphics.lineStyle(1, 0x00ff00);
                    this.debugGraphics.strokeRect(b.x, b.y, b.width, b.height);
                }
            });

            // perlas (cian)
            this.collectibles.getChildren().forEach(c => {
                const b = c.body;
                if (b) {
                    this.debugGraphics.lineStyle(1, 0x00ffff);
                    this.debugGraphics.strokeRect(b.x, b.y, b.width, b.height);
                }
            });

            // camarón (rojo)
            const bb = this.bird.body;
            if (bb) {
                this.debugGraphics.lineStyle(1, 0xff0000);
                this.debugGraphics.strokeRect(bb.x, bb.y, bb.width, bb.height);
            }
        }
    }

    // ---------------- SALTO ----------------
    saltar() {
        this.bird.setVelocityY(-350);
        this.bird.setTexture("shrimp_open");

        let bubble = this.add.image(this.bird.x - 40, this.bird.y + 10, "air")
            .setScale(1.2)
            .setAlpha(0.9);

        this.tweens.add({
            targets: bubble,
            y: bubble.y - 60,
            alpha: 0,
            duration: 800,
            ease: "Sine.easeOut",
            onComplete: () => bubble.destroy()
        });

        this.time.delayedCall(300, () => {
            this.bird.setTexture("shrimp");
        });
    }

    // ---------------- VERIFICAR CAIDA ----------------
    verificarCaida() {
        if (this.bird.y > this.alto || this.bird.y < 0) {
            this.gameOver();
        }
    }

    // ---------------- CONTAR PUNTOS Y AUMENTAR VELOCIDAD CADA 50 ----------------
    verificarPuntos() {
        this.pipes.getChildren().forEach(pipe => {
            if (pipe.getData("tipo") == "arriba") {
                if (pipe.x + pipe.displayWidth / 2 < this.bird.x && !pipe.getData("pasado")) {
                    pipe.setData("pasado", true);
                    this.puntos++;
                    this.textoPuntos.setText("Puntos: " + this.puntos);

                    // aumentar velocidad cada 50 puntos (50, 100, 150, ...)
                    if (this.puntos % 50 === 0 && this.puntos !== this.lastSpeedIncreaseAt) {
                        this.baseSpeed = Math.max(this.minSpeed, this.baseSpeed + this.speedIncreaseStep);
                        this.lastSpeedIncreaseAt = this.puntos;
                        const aviso = this.add.text(this.ancho / 2, 120, "¡Velocidad aumentada!", {
                            fontSize: "28px",
                            fill: "#ffdddd",
                            stroke: "#000000",
                            strokeThickness: 4
                        }).setOrigin(0.5);
                        this.tweens.add({ targets: aviso, alpha: 0, duration: 1400, delay: 600, onComplete: () => aviso.destroy() });
                    }
                }
            }
        });
    }

    // ---------------- CREAR TUBOS ----------------
    crearTubos() {
        const PIPE_W = 80;
        const PIPE_H = 400;
        const espacio = 200;

        // velocidad basada en baseSpeed con variación pequeña
        const minV = this.baseSpeed - this.speedVariance;
        const maxV = this.baseSpeed + this.speedVariance;
        const velocidad = Phaser.Math.Between(minV, maxV);

        const minCenterY = PIPE_H / 2 + espacio / 2;
        const maxCenterY = this.alto - PIPE_H / 2 - espacio / 2;
        const centerY = Phaser.Math.Between(minCenterY, maxCenterY);

        const topBottomY = centerY - espacio / 2;
        const bottomTopY = centerY + espacio / 2;
        const startX = this.ancho + PIPE_W / 2;

        // ---------------- CREO LOS TUBOS ----------------
        // tubo arriba
        let arriba = this.pipes.create(startX, topBottomY - PIPE_H, "pipe");
        arriba.setDisplaySize(PIPE_W, PIPE_H);
        arriba.setOrigin(0, 0);
        arriba.setFlipY(true);
        arriba.body.allowGravity = false;
        arriba.body.immovable = true;
        arriba.setVelocityX(velocidad);
        arriba.setData("tipo", "arriba");
        arriba.setData("pasado", false);
        arriba.body.setSize(Math.round(arriba.displayWidth), Math.round(arriba.displayHeight));
        arriba.body.setOffset(0, 0);

        // tubo abajo
        let abajo = this.pipes.create(startX, bottomTopY, "pipe");
        abajo.setDisplaySize(PIPE_W, PIPE_H);
        abajo.setOrigin(0, 0);
        abajo.body.allowGravity = false;
        abajo.body.immovable = true;
        abajo.setVelocityX(velocidad);
        abajo.setData("tipo", "abajo");
        abajo.body.setSize(Math.round(abajo.displayWidth), Math.round(abajo.displayHeight));
        abajo.body.setOffset(0, 0);

        // ---------------- APLICAT TINT ALEATORIO A LAS PIPES ----------------
        arriba.setTint(this._pickPipeTint());
        abajo.setTint(this._pickPipeTint());

        // ---------------- Movimiento vertical (oscilación) ----------------
        const maxAmplitude = Phaser.Math.Between(80, 160);
        const duration = Phaser.Math.Between(700, 1200);
        const deltaY = Phaser.Math.Between(-maxAmplitude, maxAmplitude);

        this.tweens.add({
            targets: [arriba, abajo],
            y: "+=" + deltaY,
            duration: duration,
            yoyo: true,
            repeat: -1,
            ease: "Sine.easeInOut"
        });

        // ---------------- Spawn de perlas ----------------
        const spawnChance = Math.random();
        if (spawnChance < 0.55) {
            const rarityRoll = Math.random();
            let valor = 1;
            let scale = 1;
            let tint = 0xffffff;

            if (rarityRoll < 0.1) { valor = 10; scale = 1; tint = 0xffd700; } // legendaria
            else if (rarityRoll < 0.20) { valor = 3; scale = 1; tint = 0x99d9ff; } // rara

            const perlaX = startX + PIPE_W / 2;
            const perlaY = centerY + Phaser.Math.Between(-20, 20);

            let perla = this.collectibles.create(perlaX, perlaY, "pearl");
            perla.setOrigin(0.5, 0.5);
            perla.setDisplaySize(Math.round(28 * scale), Math.round(28 * scale));
            perla.setTint(tint);
            perla.body.allowGravity = false;
            perla.body.immovable = true;
            perla.setVelocityX(velocidad);
            perla.setData("valor", valor);

            const hbW = Math.round(20 * scale);
            const hbH = Math.round(20 * scale);
            perla.body.setSize(hbW, hbH);
            perla.body.setOffset(Math.round((perla.displayWidth - hbW) / 2), Math.round((perla.displayHeight - hbH) / 2));

            this.tweens.add({
                targets: perla,
                y: perla.y + 6,
                duration: 700,
                yoyo: true,
                repeat: -1,
                ease: "Sine.easeInOut"
            });

            this.tweens.add({
                targets: perla,
                y: "+=" + deltaY,
                duration: duration,
                yoyo: true,
                repeat: -1,
                ease: "Sine.easeInOut"
            });
        }

        // ---------------- Limpiar objetos fuera de pantalla ----------------
        this.pipes.getChildren().forEach(pipe => {
            if (pipe.x + pipe.displayWidth < -50) {
                pipe.destroy();
            }
        });
        this.collectibles.getChildren().forEach(c => {
            if (c.x + c.displayWidth < -50) {
                c.destroy();
            }
        });
    }

    // ---------------- RECOGER PERLA ----------------
    recogerPerla(bird, perla) {
        const valor = perla.getData("valor") || 1;
        this.puntos += valor;
        this.perlas += 1;
        this.textoPuntos.setText("Puntos: " + this.puntos);
        this.textoPerlas.setText("Perlas: " + this.perlas);

        const pop = this.add.text(perla.x, perla.y - 10, "+" + valor, {
            fontSize: "20px",
            fill: "#fff",
            stroke: "#000",
            strokeThickness: 3
        });
        pop.setOrigin(0.5, 1);
        this.tweens.add({ targets: pop, y: pop.y - 30, alpha: 0, duration: 700, onComplete: () => pop.destroy() });

        perla.destroy();
    }

    // ---------------- GAME OVER ----------------
    gameOver() {
        this.scene.start("GameOver", { puntos: this.puntos, perlas: this.perlas });
    }
}