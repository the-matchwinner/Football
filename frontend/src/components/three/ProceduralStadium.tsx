import type { VenueMetadata } from "../../utils/venueRegistry";

interface ProceduralStadiumProps {
  metadata: VenueMetadata;
  hoveredEntity: string | null;
  onHoverEntity: (id: string | null) => void;
  onClickEntity: (id: string) => void;
}

export function ProceduralStadium({
  metadata,
  hoveredEntity,
  onHoverEntity,
  onClickEntity,
}: ProceduralStadiumProps) {
  const scale = metadata.id === "wembley" ? 1.1 : metadata.id === "camp_nou" ? 1.2 : 1.0;

  // Render components procedurally
  return (
    <group>
      {/* 1. Playing Field / Pitch */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[50 * scale, 35 * scale]} />
        <meshStandardMaterial
          color="#010d08"
          roughness={0.95}
          metalness={0.05}
          emissive="#000000"
          emissiveIntensity={0.05}
        />
      </mesh>

      {/* Pitch Inner Grid Line */}
      <gridHelper args={[40 * scale, 10, "#063c2c", "#010d08"]} position={[0, 0.01, 0]} />

      {/* 2. Outer Track / Ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
        <planeGeometry args={[120, 100]} />
        <meshStandardMaterial color="#0b1329" roughness={0.9} />
      </mesh>

      {/* 3. Stadium Stands (North, East, South, West Ring segments) */}
      {/* North Stand */}
      <mesh
        position={[0, 3, -22 * scale]}
        onPointerOver={() => onHoverEntity("Zone_North")}
        onPointerOut={() => onHoverEntity(null)}
        onClick={() => onClickEntity("Zone_North")}
      >
        <boxGeometry args={[45 * scale, 6, 8]} />
        <meshStandardMaterial
          color={hoveredEntity === "Zone_North" ? "#1e40af" : "#1e293b"}
          wireframe={true}
          transparent
          opacity={0.65}
        />
      </mesh>
      {/* South Stand */}
      <mesh
        position={[0, 3, 22 * scale]}
        onPointerOver={() => onHoverEntity("Zone_South")}
        onPointerOut={() => onHoverEntity(null)}
        onClick={() => onClickEntity("Zone_South")}
      >
        <boxGeometry args={[45 * scale, 6, 8]} />
        <meshStandardMaterial
          color={hoveredEntity === "Zone_South" ? "#1e40af" : "#1e293b"}
          wireframe={true}
          transparent
          opacity={0.65}
        />
      </mesh>
      {/* East Stand */}
      <mesh
        position={[22 * scale, 3, 0]}
        onPointerOver={() => onHoverEntity("Zone_East")}
        onPointerOut={() => onHoverEntity(null)}
        onClick={() => onClickEntity("Zone_East")}
      >
        <boxGeometry args={[8, 6, 36 * scale]} />
        <meshStandardMaterial
          color={hoveredEntity === "Zone_East" ? "#1e40af" : "#1e293b"}
          wireframe={true}
          transparent
          opacity={0.65}
        />
      </mesh>
      {/* West Stand */}
      <mesh
        position={[-22 * scale, 3, 0]}
        onPointerOver={() => onHoverEntity("Zone_West")}
        onPointerOut={() => onHoverEntity(null)}
        onClick={() => onClickEntity("Zone_West")}
      >
        <boxGeometry args={[8, 6, 36 * scale]} />
        <meshStandardMaterial
          color={hoveredEntity === "Zone_West" ? "#1e40af" : "#1e293b"}
          wireframe={true}
          transparent
          opacity={0.65}
        />
      </mesh>

      {/* 4. Spectator seating details (Holographic tiers) */}
      <mesh position={[0, 1.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[26 * scale, 34 * scale, 32]} />
        <meshStandardMaterial
          color="#334155"
          transparent
          opacity={0.2}
          side={2} // DoubleSide
        />
      </mesh>

      {/* 5. Canopy Roof Ring */}
      <mesh position={[0, 8, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[24 * scale, 36 * scale, 32]} />
        <meshStandardMaterial
          color="#475569"
          transparent
          opacity={0.4}
          wireframe
          side={2}
        />
      </mesh>

      {/* Canopy Columns */}
      {[-30, -10, 10, 30].map((x, idx) => (
        <group key={idx}>
          <mesh position={[x * scale, 4, -26 * scale]}>
            <cylinderGeometry args={[0.2, 0.2, 8]} />
            <meshStandardMaterial color="#475569" transparent opacity={0.5} />
          </mesh>
          <mesh position={[x * scale, 4, 26 * scale]}>
            <cylinderGeometry args={[0.2, 0.2, 8]} />
            <meshStandardMaterial color="#475569" transparent opacity={0.5} />
          </mesh>
        </group>
      ))}

      {/* 6. Base / Structural Foundation ring */}
      <mesh position={[0, 0.1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[35 * scale, 38 * scale, 64]} />
        <meshStandardMaterial color="#1e293b" transparent opacity={0.3} />
      </mesh>
    </group>
  );
}
