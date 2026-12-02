import React, { useEffect, useMemo, useRef, useState } from "react";
import { PanResponder, Platform, StyleSheet, View } from "react-native";
import { GLView, type ExpoWebGLRenderingContext } from "expo-gl";
import type { Region } from "../data/ecosystem";
import { FRAG, VERT } from "./mandelbulb";
import { useReducedMotion } from "../ui/atmosphere";

// Her fractal, live: a Mandelbulb ray-marched on the phone's GPU. Drag to turn it. It turns slowly on its own unless
// the phone asks for less motion or she is stopped. If the phone cannot draw it, the flat drawing stands in.

/** Each region grows at its own power, so each one has its own shape. */
export const POWER: Record<Region["form"], number> = { mind: 8, world: 6, creation: 4, identity: 7, knowledge: 9 };
/** Depth 1 is the smooth seed; depth 4 is every floret. */
export const ITERATIONS = [1, 1, 2, 4, 8];

/** The ray march is costly, so it draws at part resolution and the view scales it up. */
const SCALE = Platform.OS === "web" ? 0.75 : 0.5;

function webglAvailable(): boolean {
  if (Platform.OS !== "web") return true;
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

function program(gl: ExpoWebGLRenderingContext): WebGLProgram | null {
  const make = (type: number, src: string) => {
    const sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
  };
  const v = make(gl.VERTEX_SHADER, VERT), f = make(gl.FRAGMENT_SHADER, FRAG);
  const p = gl.createProgram();
  if (!v || !f || !p) return null;
  gl.attachShader(p, v);
  gl.attachShader(p, f);
  gl.linkProgram(p);
  return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
}

export function Fractal({ size, power, iterations, spin, bg = [0.045, 0.043, 0.047], label, fallback }: {
  size: number; power: number; iterations: number; spin: boolean;
  bg?: [number, number, number]; label: string; fallback: React.ReactNode;
}) {
  const [failed, setFailed] = useState(() => !webglAvailable());
  // it turns on its own only when she is running and the phone has not asked for less motion; a finger always turns it
  const reduced = useReducedMotion();
  const turning = spin && !reduced;
  const st = useRef({ yaw: 0.6, pitch: 0.55, power, iterations, spin: turning, bg, dragging: false, dirty: true });
  const raf = useRef<number | null>(null);

  useEffect(() => {
    Object.assign(st.current, { power, iterations, spin: turning, bg, dirty: true });
  }, [power, iterations, turning, bg]);
  useEffect(() => () => { if (raf.current !== null) cancelAnimationFrame(raf.current); }, []);

  const pan = useMemo(() => {
    let from = { yaw: 0, pitch: 0 };
    const end = () => { st.current.dragging = false; };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        st.current.dragging = true;
        from = { yaw: st.current.yaw, pitch: st.current.pitch };
      },
      onPanResponderMove: (_e, g) => {
        st.current.yaw = from.yaw - g.dx * 0.009;
        st.current.pitch = Math.max(-1.45, Math.min(1.45, from.pitch + g.dy * 0.009));
        st.current.dirty = true;
      },
      onPanResponderRelease: end,
      onPanResponderTerminate: end,
    });
  }, []);

  const onContextCreate = (gl: ExpoWebGLRenderingContext) => {
    const p = program(gl);
    if (!p) { setFailed(true); return; }
    gl.useProgram(p);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(p, "aPos");
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    const u = (n: string) => gl.getUniformLocation(p, n);
    const U = { res: u("uRes"), yaw: u("uYaw"), pitch: u("uPitch"), power: u("uPower"), iter: u("uIter"), zoom: u("uZoom"), bg: u("uBg") };

    let last = 0, drawn = 0;
    const frame = (now: number) => {
      raf.current = requestAnimationFrame(frame);
      const s = st.current;
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      if (s.spin && !s.dragging) { s.yaw += dt * 0.16; s.dirty = true; }
      // a slow turn needs no more than 30 frames a second; a finger gets every frame
      if (!s.dirty || (!s.dragging && now - drawn < 32)) return;
      const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
      if (!w || !h) return;
      s.dirty = false;
      drawn = now;
      gl.viewport(0, 0, w, h);
      gl.uniform2f(U.res, w, h);
      gl.uniform1f(U.yaw, s.yaw);
      gl.uniform1f(U.pitch, s.pitch);
      gl.uniform1f(U.power, s.power);
      gl.uniform1f(U.iter, s.iterations);
      gl.uniform1f(U.zoom, 3.15);
      gl.uniform3f(U.bg, s.bg[0], s.bg[1], s.bg[2]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.flush();
      gl.endFrameEXP();
    };
    raf.current = requestAnimationFrame(frame);
  };

  if (failed) return <>{fallback}</>;
  const inner = size * SCALE;
  const turn = (by: number) => { st.current.yaw += by; st.current.dirty = true; };
  return (
    <View style={[styles.stage, { width: size, height: size }]} {...pan.panHandlers}
      accessible accessibilityRole="adjustable" accessibilityLabel={label}
      accessibilityHint="Drag to turn her fractal. Swipe up or down with a screen reader to turn it."
      accessibilityActions={[{ name: "increment", label: "Turn right" }, { name: "decrement", label: "Turn left" }]}
      onAccessibilityAction={e => turn(e.nativeEvent.actionName === "increment" ? 0.5 : -0.5)}>
      <GLView onContextCreate={onContextCreate} pointerEvents="none"
        style={{ position: "absolute", width: inner, height: inner, left: (size - inner) / 2, top: (size - inner) / 2,
                 transform: [{ scale: 1 / SCALE }] }} />
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { overflow: "hidden", alignSelf: "center" },
});
