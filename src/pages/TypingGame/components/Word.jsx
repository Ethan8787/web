import { memo } from "react";

function Word({ word, typed, past }) {
  const letters = (word + typed.slice(word.length)).split("");
  return (
    <div className={"word" + (past && typed !== word ? " error" : "")}>
      {letters.map((ch, k) => {
        let state = "";
        if (k >= word.length) state = " extra";
        else if (k < typed.length) state = typed[k] === word[k] ? " correct" : " incorrect";
        return <span key={k} className={"letter" + state}>{ch}</span>;
      })}
    </div>
  );
}

export default memo(Word);
