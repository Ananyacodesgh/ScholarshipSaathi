import { formatInr } from '../types/scholarship';

interface MarqueeExample {
  scholarshipId: number;
  studentName: string;
  outcomeLabel: string;
  schemeShort: string;
  amountInr: number;
}

const ILLUSTRATIVE_EXAMPLES: MarqueeExample[] = [
  {
    scholarshipId: 2,
    studentName: 'Ananya',
    outcomeLabel: 'AICTE Pragati',
    schemeShort: 'AICTE Pragati',
    amountInr: 50000,
  },
  {
    scholarshipId: 3,
    studentName: 'Rohan',
    outcomeLabel: 'Basic Sciences',
    schemeShort: 'DST INSPIRE SHE',
    amountInr: 80000,
  },
  {
    scholarshipId: 14,
    studentName: 'Meera',
    outcomeLabel: 'Professional UG',
    schemeShort: 'Kotak Kanya',
    amountInr: 150000,
  },
  {
    scholarshipId: 1,
    studentName: 'Arjun',
    outcomeLabel: 'Central Sector',
    schemeShort: 'PM-USP CSSS',
    amountInr: 20000,
  },
  {
    scholarshipId: 13,
    studentName: 'Priya',
    outcomeLabel: '1st-Year UG',
    schemeShort: 'Reliance Foundation',
    amountInr: 200000,
  },
  {
    scholarshipId: 9,
    studentName: 'Kabir',
    outcomeLabel: 'West Bengal',
    schemeShort: 'WB SVMCM',
    amountInr: 60000,
  },
];

interface ScholarshipMarqueeProps {
  onSelectScholarship: (scholarshipId: number) => void;
}

export function ScholarshipMarquee({ onSelectScholarship }: ScholarshipMarqueeProps) {
  const doubled = [...ILLUSTRATIVE_EXAMPLES, ...ILLUSTRATIVE_EXAMPLES];

  return (
    <section className="marquee-band" aria-label="Sample Indian scholarship matches">
      <div className="marquee-track">
        {doubled.map((item, idx) => (
          <button
            key={`${item.scholarshipId}-${idx}`}
            type="button"
            className="marquee-card"
            onClick={() => onSelectScholarship(item.scholarshipId)}
          >
            <div>
              <div className="marquee-student-name">{item.studentName}</div>
              <div className="marquee-student-sub">{item.outcomeLabel}</div>
            </div>
            <div className="marquee-scheme-right">
              <div className="marquee-scheme-name">{item.schemeShort}</div>
              <div className="marquee-scheme-amount tabular-nums">
                {formatInr(item.amountInr)}
              </div>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
