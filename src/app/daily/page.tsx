import DailyChallenge from '@/components/DailyChallenge';
export const metadata={title:'每日配对挑战'};
export default function DailyPage(){
  return <main className="mx-auto max-w-lg px-5 py-10"><h1 className="text-3xl font-black">每日配对挑战</h1><DailyChallenge play/></main>;
}
