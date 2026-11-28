import { useEffect, useRef, useState, type ComponentType, type Ref } from "react";
import { Image, StyleSheet, View } from "react-native";
import { Asset } from "expo-asset";
import { File } from "expo-file-system";
import { WebView as NativeWebView } from "react-native-webview";
import type { IOSWebViewProps } from "react-native-webview/lib/WebViewTypes";
import { FractalFallback } from "./FractalFallback";
import type { CompanionState } from "../scene/types";

const pageAsset = require("../../assets/lucy-scene.html");
const still = require("../../assets/lucy-companions.png");
const metalStill = require("../../assets/liquid-silver.jpg");
type SceneWebViewHandle = Pick<NativeWebView, "injectJavaScript">;
// The SDK's WebView declaration intersects conflicting platform props.
const WebView = NativeWebView as unknown as ComponentType<IOSWebViewProps & { ref?: Ref<SceneWebViewHandle> }>;

export default function LucyScene({ variant = "characters", zoom = 0, speaking, boundary, reducedMotion }: CompanionState) {
  const [page, setPage] = useState<string>();
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const webView = useRef<SceneWebViewHandle>(null);
  const previousBoundary = useRef(boundary);

  useEffect(() => {
    let active = true;
    void Asset.fromModule(pageAsset).downloadAsync().then(asset => {
      if (!asset.localUri) throw Error("Missing bundled avatar scene");
      return new File(asset.localUri).text();
    }).then(html => { if (active) setPage(html.replace('data-scene="characters"', `data-scene="${variant}"`)); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [variant]);

  useEffect(() => {
    if (!ready) return;
    const data = JSON.stringify({ speaking, reducedMotion, zoom, word: previousBoundary.current !== boundary });
    previousBoundary.current = boundary;
    webView.current?.injectJavaScript(`window.setLucyMotion?.(${data}); true;`);
  }, [ready, speaking, boundary, reducedMotion, zoom]);

  return (
    <View style={variant === "characters" ? styles.scene : styles.fractal} accessible={variant !== "metal"}
      accessibilityLabel={variant === "fractal" ? "Three-dimensional fractal" :
        variant === "characters" ? "Lucy and her orange starfish companion" : undefined}>
      {!ready && (variant === "fractal" ? <FractalFallback /> :
        <Image source={variant === "metal" ? metalStill : still} style={styles.still}
          resizeMode={variant === "metal" ? "cover" : "contain"} accessible={false} />)}
      {!failed && page && (
        <WebView
          ref={webView}
          style={StyleSheet.absoluteFill}
          containerStyle={styles.webView}
          source={{ html: page }}
          originWhitelist={["about:blank"]}
          scrollEnabled={false}
          bounces={false}
          onShouldStartLoadWithRequest={request => request.url === "about:blank"}
          onError={() => { setReady(false); setFailed(true); }}
          onMessage={({ nativeEvent }) => {
            if (nativeEvent.data === "ready") setReady(true);
            if (nativeEvent.data === "fallback") { setReady(false); setFailed(true); }
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  scene: { width: "88%", height: "88%", alignSelf: "center", overflow: "hidden" },
  fractal: { width: "100%", height: "100%", overflow: "hidden" },
  still: { ...StyleSheet.absoluteFill, width: "100%", height: "100%" },
  webView: { ...StyleSheet.absoluteFill, backgroundColor: "transparent" },
});
