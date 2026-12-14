import { useEffect, useState } from 'react';

export interface WebGLCapability {
  supported: boolean;
  isSoftwareGl: boolean;
  isMobile: boolean;
  prefersReducedMotion: boolean;
}

function detectWebGL(): { supported: boolean; isSoftwareGl: boolean } {
  if (typeof document === 'undefined') {
    return { supported: false, isSoftwareGl: true };
  }
  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (canvas.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) {
      return { supported: false, isSoftwareGl: true };
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { supported: true, isSoftwareGl };
  } catch {
    return { supported: false, isSoftwareGl: true };
  }
}

export function useWebGLCapability(): WebGLCapability {
  const [capability, setCapability] = useState<WebGLCapability>(() => {
    const { supported, isSoftwareGl } = detectWebGL();
    const isMobile = typeof window !== 'undefined' ? window.innerWidth < 768 : false;
    const prefersReducedMotion =
      typeof window !== 'undefined'
        ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
        : false;
    return { supported, isSoftwareGl, isMobile, prefersReducedMotion };
  });

  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => {
      setCapability((prev) => ({
        ...prev,
        isMobile: window.innerWidth < 768,
        prefersReducedMotion: motionQuery.matches,
      }));
    };

    window.addEventListener('resize', update);
    motionQuery.addEventListener('change', update);
    return () => {
      window.removeEventListener('resize', update);
      motionQuery.removeEventListener('change', update);
    };
  }, []);

  return capability;
}
