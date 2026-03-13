export interface Player {
  id: string;
  name: string;
}

export const PLAYERS: Player[] = [
  { name: "小田瞳", id: "10323" },
  { name: "阿部昂大", id: "11677" },
  { name: "五十嵐伸晃", id: "1532" },
  { name: "深見亮平", id: "17332" },
  { name: "若松遼賢", id: "17333" },
  { name: "高橋将平", id: "17334" },
  { name: "諸岡大志", id: "17335" },
  { name: "GUES1", id: "11369" },
  { name: "GUES2", id: "11370" },
];

export type GameType = 'Trios' | 'Doubles' | 'Singles' | 'Gallon';

export interface GameDefinition {
  number: number;
  label: string;
  type: GameType;
  playerCount: number;
  category: '501' | 'Cricket' | '901' | '1101';
  constraints?: string;
}

export const GAMES: GameDefinition[] = [
  { number: 1, label: "901トリオス", type: 'Trios', playerCount: 3, category: '901', constraints: "14と同じ組み合わせ不可" },
  { number: 2, label: "501ダブルス", type: 'Doubles', playerCount: 2, category: '501', constraints: "501ダブルスは1人2ゲームまで" },
  { number: 3, label: "クリケット ダブルス", type: 'Doubles', playerCount: 2, category: 'Cricket', constraints: "クリケットダブルスは1人2ゲームまで" },
  { number: 4, label: "501ダブルス", type: 'Doubles', playerCount: 2, category: '501', constraints: "501ダブルスは1人2ゲームまで" },
  { number: 5, label: "クリケット ダブルス", type: 'Doubles', playerCount: 2, category: 'Cricket', constraints: "クリケットダブルスは1人2ゲームまで" },
  { number: 6, label: "501シングルス", type: 'Singles', playerCount: 1, category: '501', constraints: "シングルスは1人1ゲームのみ" },
  { number: 7, label: "クリケット シングルス", type: 'Singles', playerCount: 1, category: 'Cricket', constraints: "シングルスは1人1ゲームのみ" },
  { number: 8, label: "501ダブルス", type: 'Doubles', playerCount: 2, category: '501', constraints: "501ダブルスは1人2ゲームまで" },
  { number: 9, label: "クリケット ダブルス", type: 'Doubles', playerCount: 2, category: 'Cricket', constraints: "クリケットダブルスは1人2ゲームまで" },
  { number: 10, label: "501ダブルス", type: 'Doubles', playerCount: 2, category: '501', constraints: "501ダブルスは1人2ゲームまで" },
  { number: 11, label: "クリケット ダブルス", type: 'Doubles', playerCount: 2, category: 'Cricket', constraints: "クリケットダブルスは1人2ゲームまで" },
  { number: 12, label: "501シングルス", type: 'Singles', playerCount: 1, category: '501', constraints: "シングルスは1人1ゲームのみ" },
  { number: 13, label: "クリケット シングルス", type: 'Singles', playerCount: 1, category: 'Cricket', constraints: "シングルスは1人1ゲームのみ" },
  { number: 14, label: "クリケットトリオス", type: 'Trios', playerCount: 3, category: 'Cricket', constraints: "1と同じ組み合わせ不可" },
  { number: 15, label: "1101ガロン", type: 'Gallon', playerCount: 4, category: '1101' },
];
