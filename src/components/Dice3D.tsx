import React, { useState, useEffect, useRef } from "react";

interface Dice3DProps {
  value: number | null;
  maxValue: number;
  isRolling: boolean;
  onRollComplete?: () => void;
}

const Dice3D: React.FC<Dice3DProps> = ({
  value,
  maxValue,
  isRolling,
  onRollComplete,
}) => {
  const [displayValue, setDisplayValue] = useState<number | null>(value);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [scale, setScale] = useState(1);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isRolling) {
      // Start rolling animation
      let count = 0;
      const maxCount = 20;

      intervalRef.current = setInterval(() => {
        // Random rotation
        setRotateX(Math.random() * 720 - 360);
        setRotateY(Math.random() * 720 - 360);
        setScale(0.9 + Math.random() * 0.2);

        // Random value display
        setDisplayValue(Math.floor(Math.random() * maxValue) + 1);

        count++;

        if (count >= maxCount) {
          if (intervalRef.current) {
            clearInterval(intervalRef.current);
          }
          // Final position
          setRotateX(0);
          setRotateY(0);
          setScale(1.1);
          setDisplayValue(value);

          setTimeout(() => {
            setScale(1);
            onRollComplete?.();
          }, 300);
        }
      }, 80);
    } else {
      setDisplayValue(value);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isRolling, value, maxValue, onRollComplete]);

  // Get color based on value
  const getGradient = () => {
    if (!displayValue) return "from-gray-400 to-gray-600";
    const colors = [
      "from-red-500 to-red-700",
      "from-blue-500 to-blue-700",
      "from-green-500 to-green-700",
      "from-yellow-500 to-yellow-700",
      "from-purple-500 to-purple-700",
      "from-pink-500 to-pink-700",
      "from-indigo-500 to-indigo-700",
      "from-orange-500 to-orange-700",
    ];
    return colors[(displayValue - 1) % colors.length];
  };

  return (
    <div className="perspective-1000 w-48 h-48 mx-auto">
      <div
        className={`
          relative w-full h-full
          transition-all duration-100
          ${isRolling ? "" : "transition-transform duration-500"}
        `}
        style={{
          transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(${scale})`,
          transformStyle: "preserve-3d",
        }}
      >
        {/* Main dice face */}
        <div
          className={`
            absolute inset-0
            bg-gradient-to-br ${getGradient()}
            rounded-3xl
            shadow-2xl
            flex items-center justify-center
            border-4 border-white/20
          `}
          style={{
            boxShadow: isRolling
              ? "0 0 40px rgba(255,255,255,0.5), 0 25px 50px -12px rgba(0, 0, 0, 0.5)"
              : "0 25px 50px -12px rgba(0, 0, 0, 0.5)",
          }}
        >
          {/* Inner glow */}
          <div className="absolute inset-4 bg-white/10 rounded-2xl" />

          {/* Value display */}
          <span
            className={`
              relative z-10 text-white font-black
              transition-all duration-200
              ${displayValue ? "text-8xl" : "text-6xl"}
              ${isRolling ? "animate-pulse" : ""}
            `}
            style={{
              textShadow: "0 4px 8px rgba(0,0,0,0.3)",
            }}
          >
            {displayValue || "?"}
          </span>

          {/* Decorative dots */}
          <div className="absolute top-4 left-4 w-3 h-3 bg-white/30 rounded-full" />
          <div className="absolute top-4 right-4 w-3 h-3 bg-white/30 rounded-full" />
          <div className="absolute bottom-4 left-4 w-3 h-3 bg-white/30 rounded-full" />
          <div className="absolute bottom-4 right-4 w-3 h-3 bg-white/30 rounded-full" />
        </div>
      </div>
    </div>
  );
};

export default Dice3D;
