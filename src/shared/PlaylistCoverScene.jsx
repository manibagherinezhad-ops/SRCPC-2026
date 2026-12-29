import React, { useState } from "react";
import { partsForCover } from "./trackCoverParts";

export function PlaylistCoverScene({ artworkKey, cover, highlight, shade, loadedCover, playing }) {
  const [scene, setScene] = useState(() => ({
    active: { artworkKey, cover, highlight, shade },
    outgoing: null,
  }));
  if (scene.active.cover !== cover) {
    setScene({
      active: { artworkKey, cover, highlight, shade },
      outgoing: { ...scene.active, ready: scene.active.cover === loadedCover },
    });
  }

  function finishExit(event) {
    if (event.target === event.currentTarget && event.animationName === "playlist-cover-scene-exit") {
      const cover = event.currentTarget.dataset.cover;
      setScene(current => current.outgoing?.cover === cover ? { ...current, outgoing: null } : current);
    }
  }

  return (
    <div className="playlist-feature-art" aria-hidden="true">
      {[scene.outgoing, scene.active].filter(Boolean).map((layer) => {
        const outgoing = layer === scene.outgoing;
        const ready = outgoing ? layer.ready : layer.cover === loadedCover;
        return (
          <div key={layer.cover} className="playlist-cover-scene" data-outgoing={outgoing}
            data-cover={layer.cover} data-ready={ready} data-playing={!outgoing && playing}
            onAnimationEnd={outgoing ? finishExit : undefined}
            style={{
              "--scene-accent": layer.highlight,
              "--scene-shade": layer.shade,
              "--scene-cover": `url("${layer.cover}")`,
            }}>
            <div className="playlist-cover-guides" />
            <div className="playlist-cover-pieces">
              {partsForCover(layer.artworkKey).map((part, index) => {
                const [x, y] = part.center;
                const [left, top, turn] = part.placement;
                return <span key={index} className="playlist-cover-piece" style={{
                  "--piece-clip": part.clip,
                  "--piece-hole": part.hole,
                  "--piece-origin": `${x}% ${y}%`,
                  "--piece-x": `${left - x}%`,
                  "--piece-y": `${top - y}%`,
                  "--piece-turn": `${turn}deg`,
                  "--piece-scale": part.scale ?? 1,
                  "--piece-delay": `${index * 54}ms`,
                }} />;
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
