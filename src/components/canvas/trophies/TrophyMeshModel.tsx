import type { TrophyMeshKind } from '../../../core/villageTrophies';

export function TrophyMeshModel({
  kind,
  accentHex,
}: {
  kind: TrophyMeshKind;
  accentHex: string;
}) {
  switch (kind) {
    case 'amphora':
      return (
        <group>
          {/* Tapered foot */}
          <mesh position={[0, 0.05, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.1, 0.08, 14]} />
            <meshStandardMaterial color="#9a3412" roughness={0.45} />
          </mesh>
          {/* Belly */}
          <mesh position={[0, 0.2, 0]} scale={[1, 1.25, 1]} castShadow>
            <sphereGeometry args={[0.14, 16, 14]} />
            <meshStandardMaterial color={accentHex} roughness={0.4} />
          </mesh>
          {/* Aegean-blue meander waist band */}
          <mesh position={[0, 0.21, 0]}>
            <cylinderGeometry args={[0.143, 0.143, 0.055, 16]} />
            <meshStandardMaterial color="#0b4f9c" roughness={0.35} />
          </mesh>
          {/* Neck & gold rim */}
          <mesh position={[0, 0.36, 0]} castShadow>
            <cylinderGeometry args={[0.075, 0.055, 0.12, 14]} />
            <meshStandardMaterial color={accentHex} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.42, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.075, 0.018, 8, 16]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.55} roughness={0.25} />
          </mesh>
          {/* Twin curved handles */}
          {[-1, 1].map((side) => (
            <mesh
              key={side}
              position={[side * 0.12, 0.3, 0]}
              rotation={[0, 0, side * 0.2]}
              castShadow
            >
              <torusGeometry args={[0.065, 0.014, 8, 14, Math.PI]} />
              <meshStandardMaterial color="#fbbf24" metalness={0.5} roughness={0.3} />
            </mesh>
          ))}
        </group>
      );

    case 'golden_lyre':
      return (
        <group>
          {/* Cobalt & gold soundbox base */}
          <mesh position={[0, 0.08, 0]} castShadow>
            <cylinderGeometry args={[0.13, 0.15, 0.12, 14]} />
            <meshStandardMaterial color="#0b4f9c" roughness={0.35} />
          </mesh>
          {/* Left & right golden lyre arms */}
          {[-1, 1].map((side) => (
            <mesh
              key={side}
              position={[side * 0.11, 0.25, 0]}
              rotation={[0, 0, -side * 0.18]}
              castShadow
            >
              <cylinderGeometry args={[0.022, 0.028, 0.28, 10]} />
              <meshStandardMaterial
                color="#fbbf24"
                emissive="#d97706"
                emissiveIntensity={0.22}
                metalness={0.65}
                roughness={0.22}
              />
            </mesh>
          ))}
          {/* Top crossbar */}
          <mesh position={[0, 0.38, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.022, 0.022, 0.3, 10]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.65} roughness={0.22} />
          </mesh>
          {/* Finials */}
          {[-0.14, 0.14].map((fx, idx) => (
            <mesh key={idx} position={[fx, 0.38, 0]}>
              <sphereGeometry args={[0.032, 10, 10]} />
              <meshStandardMaterial color="#fde68a" metalness={0.7} roughness={0.2} />
            </mesh>
          ))}
          {/* Four harp strings */}
          {[-0.06, -0.02, 0.02, 0.06].map((sx, idx) => (
            <mesh key={idx} position={[sx, 0.25, 0]}>
              <cylinderGeometry args={[0.005, 0.005, 0.24, 6]} />
              <meshStandardMaterial color="#fef9c3" emissive="#fde047" emissiveIntensity={0.35} />
            </mesh>
          ))}
        </group>
      );

    case 'wisdom_scroll':
      return (
        <group>
          {/* Angled parchment body */}
          <mesh position={[0, 0.2, 0]} rotation={[-0.35, 0, 0]} castShadow>
            <boxGeometry args={[0.24, 0.28, 0.035]} />
            <meshStandardMaterial color="#fef3c7" roughness={0.65} />
          </mesh>
          {/* Top & bottom rolled parchment cylinders */}
          <mesh position={[0, 0.33, -0.04]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.036, 0.036, 0.28, 12]} />
            <meshStandardMaterial color="#fde68a" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.08, 0.05]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.036, 0.036, 0.28, 12]} />
            <meshStandardMaterial color="#fde68a" roughness={0.5} />
          </mesh>
          {/* Gold roller knobs */}
          {[-0.15, 0.15].flatMap((kx) =>
            [
              [0.33, -0.04],
              [0.08, 0.05],
            ].map(([ky, kz], idx) => (
              <mesh key={`${kx}-${idx}`} position={[kx, ky, kz]}>
                <sphereGeometry args={[0.028, 10, 10]} />
                <meshStandardMaterial color="#fbbf24" metalness={0.6} roughness={0.25} />
              </mesh>
            )),
          )}
          {/* Aegean-blue seal & ribbon */}
          <mesh position={[0, 0.2, 0.022]} rotation={[-0.35, 0, 0]}>
            <cylinderGeometry args={[0.045, 0.045, 0.02, 14]} />
            <meshStandardMaterial
              color={accentHex}
              emissive="#1d74d2"
              emissiveIntensity={0.25}
              roughness={0.3}
            />
          </mesh>
        </group>
      );

    case 'agora_amphora':
      return (
        <group>
          {/* Pedestal base */}
          <mesh position={[0, 0.04, 0]} castShadow>
            <cylinderGeometry args={[0.08, 0.11, 0.07, 14]} />
            <meshStandardMaterial color="#0b4f9c" roughness={0.4} />
          </mesh>
          {/* Slender fluted body */}
          <mesh position={[0, 0.22, 0]} castShadow>
            <cylinderGeometry args={[0.095, 0.13, 0.26, 16]} />
            <meshStandardMaterial color={accentHex} roughness={0.42} />
          </mesh>
          {/* Gold & white geometric stripe */}
          <mesh position={[0, 0.23, 0]}>
            <cylinderGeometry args={[0.116, 0.122, 0.055, 16]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.5} roughness={0.25} />
          </mesh>
          {/* Tapered lid & gold finial */}
          <mesh position={[0, 0.38, 0]} castShadow>
            <coneGeometry args={[0.1, 0.09, 14]} />
            <meshStandardMaterial color="#0b4f9c" roughness={0.38} />
          </mesh>
          <mesh position={[0, 0.44, 0]}>
            <sphereGeometry args={[0.03, 10, 10]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.65} roughness={0.2} />
          </mesh>
          {/* Handles */}
          {[-1, 1].map((side) => (
            <mesh key={side} position={[side * 0.12, 0.28, 0]} castShadow>
              <torusGeometry args={[0.055, 0.013, 8, 12, Math.PI]} />
              <meshStandardMaterial color="#fbbf24" metalness={0.5} roughness={0.3} />
            </mesh>
          ))}
        </group>
      );

    case 'owl_statue':
      return (
        <group>
          {/* Owl chubby body */}
          <mesh position={[0, 0.18, 0]} scale={[1, 1.2, 0.92]} castShadow>
            <sphereGeometry args={[0.145, 16, 14]} />
            <meshStandardMaterial color={accentHex} roughness={0.45} />
          </mesh>
          {/* Cycladic white belly */}
          <mesh position={[0, 0.16, 0.09]} scale={[0.75, 0.9, 0.5]}>
            <sphereGeometry args={[0.11, 12, 12]} />
            <meshStandardMaterial color="#ffffff" roughness={0.5} />
          </mesh>
          {/* Head */}
          <mesh position={[0, 0.34, 0.01]} castShadow>
            <sphereGeometry args={[0.115, 14, 14]} />
            <meshStandardMaterial color={accentHex} roughness={0.45} />
          </mesh>
          {/* Golden wisdom eye rings & pupils */}
          {[-0.048, 0.048].map((ex, idx) => (
            <group key={idx} position={[ex, 0.35, 0.098]}>
              <mesh>
                <sphereGeometry args={[0.034, 10, 10]} />
                <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={0.25} />
              </mesh>
              <mesh position={[0, 0, 0.022]}>
                <sphereGeometry args={[0.016, 8, 8]} />
                <meshStandardMaterial color="#0b2545" roughness={0.2} />
              </mesh>
            </group>
          ))}
          {/* Gold beak */}
          <mesh position={[0, 0.32, 0.125]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.026, 0.05, 6]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.45} roughness={0.3} />
          </mesh>
          {/* Ear tufts */}
          {[-0.075, 0.075].map((tx, idx) => (
            <mesh
              key={idx}
              position={[tx, 0.44, 0]}
              rotation={[0, 0, tx < 0 ? 0.35 : -0.35]}
              castShadow
            >
              <coneGeometry args={[0.03, 0.07, 6]} />
              <meshStandardMaterial color="#0b4f9c" roughness={0.45} />
            </mesh>
          ))}
        </group>
      );

    case 'pegasus_crest':
      return (
        <group>
          {/* Crest shield / plinth */}
          <mesh position={[0, 0.11, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.14, 0.16, 14]} />
            <meshStandardMaterial color="#0b4f9c" roughness={0.35} />
          </mesh>
          {/* Pegasus white chest & neck */}
          <mesh position={[0, 0.25, 0.02]} rotation={[-0.2, 0, 0]} castShadow>
            <capsuleGeometry args={[0.075, 0.12, 6, 12]} />
            <meshStandardMaterial color="#ffffff" roughness={0.35} />
          </mesh>
          {/* Head & snout */}
          <mesh position={[0, 0.37, 0.07]} rotation={[0.35, 0, 0]} castShadow>
            <boxGeometry args={[0.095, 0.095, 0.16]} />
            <meshStandardMaterial color="#ffffff" roughness={0.35} />
          </mesh>
          {/* Sky-blue mane */}
          <mesh position={[0, 0.33, -0.04]} rotation={[-0.2, 0, 0]}>
            <boxGeometry args={[0.045, 0.16, 0.06]} />
            <meshStandardMaterial color={accentHex} roughness={0.4} />
          </mesh>
          {/* Spread Olympus Gold wings */}
          {[-1, 1].map((side) => (
            <mesh
              key={side}
              position={[side * 0.13, 0.27, -0.02]}
              rotation={[0.2, side * 0.25, -side * 0.45]}
              castShadow
            >
              <boxGeometry args={[0.16, 0.2, 0.028]} />
              <meshStandardMaterial
                color="#fbbf24"
                emissive="#f59e0b"
                emissiveIntensity={0.22}
                metalness={0.55}
                roughness={0.25}
              />
            </mesh>
          ))}
        </group>
      );

    case 'sun_crown':
      return (
        <group>
          {/* Royal Aegean-navy velvet display cushion */}
          <mesh position={[0, 0.09, 0]} scale={[1.1, 0.65, 1.1]} castShadow>
            <sphereGeometry args={[0.14, 14, 12]} />
            <meshStandardMaterial color="#0b4f9c" roughness={0.75} />
          </mesh>
          {/* Gold circlet */}
          <mesh position={[0, 0.19, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.13, 0.025, 10, 24]} />
            <meshStandardMaterial
              color="#fbbf24"
              emissive="#f59e0b"
              emissiveIntensity={0.3}
              metalness={0.7}
              roughness={0.2}
            />
          </mesh>
          {/* Radiating Helios sun rays */}
          {Array.from({ length: 7 }).map((_, idx) => {
            const angle = (idx / 7) * Math.PI * 2;
            const r = 0.13;
            return (
              <mesh
                key={idx}
                position={[Math.cos(angle) * r, 0.28, Math.sin(angle) * r]}
                rotation={[Math.sin(angle) * 0.2, 0, -Math.cos(angle) * 0.2]}
                castShadow
              >
                <coneGeometry args={[0.026, 0.14, 5]} />
                <meshStandardMaterial
                  color="#fde047"
                  emissive="#f59e0b"
                  emissiveIntensity={0.35}
                  metalness={0.65}
                  roughness={0.2}
                />
              </mesh>
            );
          })}
        </group>
      );

    case 'odyssey_ship':
      return (
        <group>
          {/* Aegean sea wave base */}
          <mesh position={[0, 0.04, 0]} castShadow>
            <cylinderGeometry args={[0.16, 0.17, 0.04, 16]} />
            <meshStandardMaterial color="#1d74d2" roughness={0.35} />
          </mesh>
          {/* Trireme hull */}
          <mesh position={[0, 0.11, 0]} scale={[1.45, 0.7, 0.72]} castShadow>
            <sphereGeometry args={[0.14, 14, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
            <meshStandardMaterial color="#b45309" roughness={0.45} />
          </mesh>
          {/* Golden curved prow & stern */}
          {[-0.18, 0.18].map((px, idx) => (
            <mesh
              key={idx}
              position={[px, 0.16, 0]}
              rotation={[0, 0, px < 0 ? 0.55 : -0.55]}
              castShadow
            >
              <coneGeometry args={[0.032, 0.12, 8]} />
              <meshStandardMaterial color="#fbbf24" metalness={0.6} roughness={0.25} />
            </mesh>
          ))}
          {/* Mast */}
          <mesh position={[0, 0.26, 0]} castShadow>
            <cylinderGeometry args={[0.014, 0.018, 0.34, 8]} />
            <meshStandardMaterial color="#78350f" />
          </mesh>
          {/* Billowing white & cobalt sail */}
          <mesh position={[0, 0.27, 0.02]} castShadow>
            <boxGeometry args={[0.2, 0.18, 0.025]} />
            <meshStandardMaterial color="#ffffff" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.27, 0.036]}>
            <boxGeometry args={[0.06, 0.18, 0.01]} />
            <meshStandardMaterial color="#0b4f9c" roughness={0.45} />
          </mesh>
          {/* Top golden pennant */}
          <mesh position={[0.04, 0.42, 0]} rotation={[0, 0, -Math.PI / 2]}>
            <coneGeometry args={[0.024, 0.08, 4]} />
            <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={0.3} />
          </mesh>
        </group>
      );
  }
}
