// Ranking – Platzhalter. Besitzer: Spiele-Agent für "ranking".
import type { GameProps } from '@/core/types';
import { Button, GameFrame } from '@/ui';

export default function Game({ onExit }: GameProps) {
  return (
    <GameFrame title="Ranking" onExit={onExit} footer={<Button variant="secondary" onClick={onExit}>Zurück</Button>}>
      <p>Dieses Spiel wird gerade gebaut.</p>
    </GameFrame>
  );
}
