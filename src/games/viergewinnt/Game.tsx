// Vier gewinnt – Platzhalter. Besitzer: Spiele-Agent für "viergewinnt".
import type { GameProps } from '@/core/types';
import { Button, GameFrame } from '@/ui';

export default function Game({ onExit }: GameProps) {
  return (
    <GameFrame title="Vier gewinnt" onExit={onExit} footer={<Button variant="secondary" onClick={onExit}>Zurück</Button>}>
      <p>Dieses Spiel wird gerade gebaut.</p>
    </GameFrame>
  );
}
