import type { Section } from '../../lib/game'

const teams = ['Chiefs', 'Eagles']
type Prop = [text: string, choices?: string[] | number]

function section(id: number, name: string, props: Prop[]): Section {
  return {
    id: String(id),
    name,
    questions: props.map(([text, choices = ['Y', 'N']], index) => ({
      id: `${id}.${index}`,
      text,
      questionType: 'radio',
      options: typeof choices === 'number' ? ['O', 'U'] : choices,
      lineValue: typeof choices === 'number' ? choices : null,
    })),
  }
}

// An independent practice sheet based on the LIX matchup. Never posted to the API.
export const practice = [
  section(1, 'Pregame', [
    ['What will the coin toss be?', ['Heads', 'Tails']],
    ['Who will win the coin toss?', teams],
    ['How long will the national anthem last (in seconds)?', 120.5],
    ['Will the anthem singer wear a hat?'],
    ['Who will receive the opening kickoff?', teams],
  ]),
  section(2, 'Game props', [
    ['Which team will score first?', teams],
    ['What will the first score be?', ['Touchdown', 'Field goal', 'Safety']],
    ['How many points will be scored in the first half?', 23.5],
    ['Will there be a successful two-point conversion?'],
    ['Will the game go to overtime?'],
    ['Who will win the Super Bowl?', teams],
  ]),
  section(3, 'Player props', [
    ['How many yards will Patrick Mahomes throw for?', 250.5],
    ['Will Jalen Hurts score a rushing touchdown?'],
    ['How many catches will Travis Kelce make?', 6.5],
    ['Will Saquon Barkley score the first touchdown?'],
    ['Which team will have the longest reception?', teams],
  ]),
  section(4, 'Halftime show', [
    ['Will there be a surprise guest?'],
    ['How many songs will be performed?', 9.5],
    ['Will there be a costume change?'],
    ['Will the show end with fireworks?'],
  ]),
  section(5, 'Just for fun', [
    ['Will the first commercial break feature a car ad?'],
    ['Will a coach get caught on camera yelling at a referee?'],
    [
      'What color will the sports drink shower be?',
      ['Yellow', 'Orange', 'Blue', 'Purple', 'Other', 'No shower'],
    ],
    ['Who will the MVP thank first?', ['Teammates', 'Family', 'God', 'Fans', 'Other', 'Nobody']],
  ]),
]
