import { Component, Suspense, useMemo, type ReactNode } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

interface ErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class GlbErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

interface LoadedGlbSceneProps {
  url: string;
  scale?: number | [number, number, number];
}

function LoadedGlbScene({ url, scale = 1 }: LoadedGlbSceneProps) {
  const gltf = useGLTF(url);

  const clonedScene = useMemo(() => {
    const clone = gltf.scene.clone(true);
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    return clone;
  }, [gltf.scene]);

  return <primitive object={clonedScene} scale={scale} />;
}

export interface GlbAssetSlotProps {
  url: string | null;
  scale?: number | [number, number, number];
  fallback: ReactNode;
}

/**
 * Loads a Cloudflare R2 `.glb` model when `VITE_R2_ASSETS_BASE_URL` is configured,
 * seamlessly rendering the stylized low-poly procedural `fallback` while loading,
 * when unconfigured, or if an R2 object fails to fetch.
 */
export function GlbAssetSlot({ url, scale, fallback }: GlbAssetSlotProps) {
  if (!url) {
    return <>{fallback}</>;
  }

  return (
    <GlbErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <LoadedGlbScene url={url} scale={scale} />
      </Suspense>
    </GlbErrorBoundary>
  );
}
