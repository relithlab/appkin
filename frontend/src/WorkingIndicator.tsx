import { useEffect, useState } from "react";
import { Icon } from "./icons";

const phrases = {
  design: ["Thinking through your idea…", "Shaping your app…", "Bringing it together…"],
  build: ["Creating your app…", "Bringing your screens to life…", "Putting everything together…"],
};
export default function WorkingIndicator({ mode = "design" }: { mode?: "design" | "build" }) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    setIndex(0);
    const timer = window.setInterval(() => setIndex(value => (value + 1) % phrases[mode].length), 10000);
    return () => window.clearInterval(timer);
  }, [mode]);
  return <div className="studio-progress" role="status" aria-live="polite">
    <Icon name="LoaderCircle" size={21} />
    <strong className="studio-working-phrase" key={index}>{phrases[mode][index]}</strong>
  </div>;
}
