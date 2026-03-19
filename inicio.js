class Inicio extends Phaser.Scene{
    constructor(){
        super("Inicio");
    }

    preload(){
        // cargo imágenes y demás assets
        this.load.image("fondo","Fondo_SH.png");
        this.load.image("shrimp","SH1.png");
        this.load.image("shrimp_open","assets/SH2.png"); 
        this.load.image("air","Bubbles.png");
        this.load.image("pipe","pipe.png");
        this.load.image("pearl","pearl.png");
        this.load.image("pearl_rare","pearl_rare.png");
        this.load.image("pearl_legend","pearl_legend.png");

        // ---------------- MÚSICA ----------------
        this.load.audio("music", "Flamingo.mp3");
    }

    create(){
        // ACTIVIDAD:
        // Cambiar estas posiciones fijas para que se adapten al tamaño del celular
        // usando this.scale.width y this.scale.height

        this.add.image(this.scale.width / 2,this.scale.height / 2 ,"fondo")
            .setDisplaySize(this.scale.width,this.scale.height);

        this.add.text(60,200,"Camaron\nCriminal\nNadador\n Mutilador\n El videojuego",{
            fontSize:"28px",
            fill:"#ffffff",
            fontStyle: "bold",
            stroke: "#000000",
            align: 'center',
            strokeThickness: 6,
            backgroundColor: "rgba(0, 0, 0, 0.5)"
        });

        let boton = this.add.text(
            this.scale.width / 2,
            this.scale.height / 2 + 80,
            "Play",
            {
                fontSize: "32px",
                color: "#000000",
                backgroundColor: "#2c82d3a6",
                stroke: "#ffffff",
                fontStyle: "bold",
                strokeThickness: 3,
                padding: { x: 20, y: 10 }
            }
        ).setOrigin(0.5);

        boton.setInteractive();
        boton.on("pointerdown", () => {
            this.scene.start("Juego");
        });

        // ---------------- REPRODUCIR MÚSICA ----------------
        try {
            this.sound.play("music", { loop: true, volume: 0.5 });
        } catch (e) {
            // algunos entornos pueden lanzar si el audio no está listo; lo manejamos con evento
        }

        // Si el navegador bloqueó el autoplay, al primer pointerdown reintentamos
        const resumeAudio = () => {
            if (!this.sound.locked) {
                // ya está disponible, nada que hacer
                this.input.off('pointerdown', resumeAudio);
                return;
            }
            // desbloqueamos audio en navegadores que requieren interacción
            this.sound.resumeAll();
            // si la pista no está sonando, la iniciamos
            if (!this.sound.get('music')) {
                this.sound.play("music", { loop: true, volume: 0.5 });
            } else {
                // si existe pero está pausada, la reanudamos
                const m = this.sound.get('music');
                if (m && !m.isPlaying) m.play();
            }
            this.input.off('pointerdown', resumeAudio);
        };

        // algunos navegadores marcan this.sound.locked = true hasta interacción
        this.input.on('pointerdown', resumeAudio);
    }
}