import Svg, { Defs, G, Path, RadialGradient, Stop } from "react-native-svg";

export function FractalFallback() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 160 160" accessibilityElementsHidden>
      <Defs>
        <RadialGradient id="fold-light" cx="44%" cy="34%" r="64%">
          <Stop offset="0%" stopColor="#feebc1" />
          <Stop offset="55%" stopColor="#ae6b71" />
          <Stop offset="100%" stopColor="#1e5446" />
        </RadialGradient>
      </Defs>
      <Path
        d="M76 16 C95 3 111 25 121 34 C146 37 141 66 147 76 C158 95 141 117 125 123 C113 149 85 146 73 139 C54 150 31 133 29 120 C13 108 11 85 18 75 C8 56 27 36 42 37 C44 20 64 12 76 16 Z"
        fill="url(#fold-light)"
      />
      <G fill="none" strokeWidth={2.1} opacity={0.8}>
        {Array.from({ length: 8 }, (_, index) => (
          <Path key={index} rotation={index * 45} originX={80} originY={80}
            d="M80 80 C66 91 49 69 61 48 C70 33 96 36 97 53 C97 66 76 72 77 55 C79 49 86 48 88 53"
            stroke={index % 2 === 0 ? "#f9c79a" : "#9dd4b2"}
          />
        ))}
      </G>
    </Svg>
  );
}
