import React from "react";
import Svg, { Circle, G, Ellipse, Path } from "react-native-svg";

export default function Pizza({ id = 0, width = 104 }) {
  return (
    <Svg width={width} height={width} viewBox="0 0 200 200">
      <Circle cx="100" cy="104" r="94" fill="#55280e" opacity=".16" />
      <Circle cx="100" cy="100" r="94" fill="#b45c24" />
      <Circle cx="100" cy="97" r="92" fill="#f6af52" />
      <Circle cx="100" cy="97" r="81" fill="#c9441e" />
      <Circle cx="100" cy="97" r="76" fill="#ffda85" />
      {Array.from({ length: 32 }, (_, i) => (
        <G key={i} rotation={i * 137} origin="100,97">
          <Ellipse cx="100" cy="10" rx={(i % 4) + 1} ry="1.5" fill="#a85326" />
          <Circle
            cx="100"
            cy={26 + ((i * 19) % 70)}
            r={4 + (i % 6)}
            fill={i % 2 ? "#ffefac" : "#efac44"}
          />
        </G>
      ))}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <G key={i} rotation={i * 45} origin="100,97">
          <Path
            d="M100 97 L65 12"
            stroke="#99461a"
            opacity=".36"
            strokeWidth="1.6"
          />
          <Circle
            cx="100"
            cy="40"
            r="15"
            fill={["#e33c21", "#ab3920", "#fff5bc", "#b92916", "#de9236"][id]}
          />
          <Circle cx="96" cy="36" r="3" fill="#fff" opacity=".32" />
          {id === 1 ? (
            <Circle
              cx="114"
              cy="60"
              r="12"
              stroke="#ae577a"
              strokeWidth="3"
              fill="none"
            />
          ) : (
            <Ellipse
              cx="115"
              cy="57"
              rx="6"
              ry="12"
              rotation="32"
              origin="115,57"
              fill={id === 4 ? "#ffc326" : "#398340"}
            />
          )}
          {i % 2 === 0 && (
            <Circle
              cx="98"
              cy="72"
              r="13"
              fill={id === 3 ? "#c02d17" : "#fff3ca"}
            />
          )}
        </G>
      ))}
    </Svg>
  );
}
