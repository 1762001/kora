
import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VRMLoaderPlugin } from '@pixiv/three-vrm';
import './KoraScene.css';

const environments = {
  aurora: {
    name: 'Aurora',
    background: '#11152e',
    className: 'aurora',
  },
  sakura: {
    name: 'Sakura',
    background: '#301c35',
    className: 'sakura',
  },
  midnight: {
    name: 'Midnight',
    background: '#101b2b',
    className: 'midnight',
  },
};

function CharacterPlaceholder() {
  const orb = useRef();
  const ring = useRef();

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    if (orb.current) {
      orb.current.position.y = 1.1 + Math.sin(t * 1.2) * 0.08;
      orb.current.scale.setScalar(1 + Math.sin(t * 1.5) * 0.025);
    }

    if (ring.current) {
      ring.current.rotation.y = t * 0.35;
    }
  });

  return (
    <group>
      <mesh ref={orb} position={[0, 1.1, 0]}>
        <icosahedronGeometry args={[0.32, 2]} />
        <meshStandardMaterial
          color="#b7a5ff"
          emissive="#7559ff"
          emissiveIntensity={2}
          roughness={0.25}
          metalness={0.5}
        />
      </mesh>

      <mesh ref={ring} position={[0, 1.1, 0]}>
        <torusGeometry args={[0.55, 0.012, 12, 100]} />
        <meshStandardMaterial
          color="#d9caff"
          emissive="#9274ff"
          emissiveIntensity={1.5}
        />
      </mesh>

      <Html position={[0, 0.25, 0]} center>
        <div className="model-hint">
          <strong>KORA is preparing</strong>
          <span>Add your kora.vrm model to bring her to life.</span>
        </div>
      </Html>
    </group>
  );
}

function KoraAvatar() {
  const [vrm, setVrm] = useState(null);
  const [modelError, setModelError] = useState(false);
  const chestRef = useRef(null);
  const hipsRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    const loader = new GLTFLoader();

    loader.register((parser) => new VRMLoaderPlugin(parser));

    loader.load(
      '/models/kora.vrm',
      (gltf) => {
        if (cancelled) return;

        const loadedVrm = gltf.userData.vrm;

        if (!loadedVrm) {
          setModelError(true);
          return;
        }

        chestRef.current =
          loadedVrm.humanoid?.getNormalizedBoneNode('chest');

        hipsRef.current =
          loadedVrm.humanoid?.getNormalizedBoneNode('hips');

        setVrm(loadedVrm);
      },
      undefined,
      (error) => {
        console.error('KORA model loading failed:', error);
        if (!cancelled) setModelError(true);
      }
    );

    return () => {
      cancelled = true;
    };
  }, []);

  useFrame((_, delta) => {
    if (!vrm) return;

    vrm.update(delta);

    const t = performance.now() * 0.001;

    if (chestRef.current) {
      chestRef.current.rotation.x = Math.sin(t * 1.2) * 0.018;
    }

    if (hipsRef.current) {
      hipsRef.current.rotation.y = Math.sin(t * 0.6) * 0.025;
    }
  });

  if (!vrm) {
    return <CharacterPlaceholder />;
  }

  return (
    <primitive
      object={vrm.scene}
      position={[0, 0, 0]}
      rotation={[0, 0, 0]}
      scale={1}
    />
  );
}

function Stage({ environment }) {
  const selected = environments[environment];

  return (
    <>
      <color attach="background" args={[selected.background]} />

      <ambientLight intensity={1.5} />

      <directionalLight
        position={[3, 6, 5]}
        intensity={2.2}
        color="#fff0f7"
      />

      <pointLight
        position={[-3, 2, -2]}
        intensity={35}
        color="#9d80ff"
      />

      <pointLight
        position={[3, 1, 2]}
        intensity={20}
        color="#ff9bd6"
      />

      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.04, 0]}
        receiveShadow
      >
        <circleGeometry args={[8, 80]} />
        <meshStandardMaterial
          color="#28223f"
          roughness={0.8}
          metalness={0.2}
        />
      </mesh>

      <mesh position={[0, 0.01, 0]}>
        <cylinderGeometry args={[0.9, 1.1, 0.08, 64]} />
        <meshStandardMaterial
          color="#40335e"
          metalness={0.65}
          roughness={0.3}
        />
      </mesh>

      <KoraAvatar />
    </>
  );
}

export default function KoraScene({
  voiceEnabled,
  voiceStatus,
  conversationActive,
  loading,
  error,
  onToggleVoice,
}) {
  const [environment, setEnvironment] = useState('aurora');

  return (
    <main className={`kora-screen ${environments[environment].className}`}>
      <header className="kora-topbar">
        <div className="kora-brand">
          <div className="kora-logo">K</div>
          <div>
            <h1>KORA</h1>
            <span>Your personal AI companion</span>
          </div>
        </div>

        <div className="kora-online">
          <span className="online-dot" />
          {loading ? 'Thinking' : voiceEnabled ? 'Voice active' : 'Online'}
        </div>
      </header>

      <section className="kora-stage">
        <Canvas
          camera={{ position: [0, 1.15, 4.5], fov: 30 }}
          dpr={[1, 1.75]}
          gl={{ antialias: true, alpha: false }}
        >
          <Stage environment={environment} />
        </Canvas>
      </section>

      <div className="kora-environments">
        {Object.entries(environments).map(([key, item]) => (
          <button
            key={key}
            className={environment === key ? 'environment-active' : ''}
            onClick={() => setEnvironment(key)}
            type="button"
          >
            {item.name}
          </button>
        ))}
      </div>

      <footer className="kora-bottom">
        <div className="kora-status">
          <span className={voiceEnabled ? 'status-pulse active' : 'status-pulse'} />
          <span>{voiceStatus}</span>
          {conversationActive && <small>Conversation active</small>}
        </div>

        <button
          type="button"
          className={`kora-mic ${voiceEnabled ? 'mic-active' : ''}`}
          onClick={onToggleVoice}
          aria-label={voiceEnabled ? 'Disable voice' : 'Activate KORA'}
        >
          {voiceEnabled ? 'Ⅱ' : '🎙'}
        </button>

        <span className="kora-mic-label">
          {voiceEnabled ? 'Turn off microphone' : 'Talk to KORA'}
        </span>

        {error && <p className="kora-error" role="alert">{error}</p>}
      </footer>
    </main>
  );
}
