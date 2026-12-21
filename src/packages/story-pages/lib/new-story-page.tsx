"use client";

import { AccountFrame } from "../../account-pages/shell";
import { useMessages } from "../../i18n/client";
import { NewStoryForm, type NewStoryFormProps } from "./new-story-form";
import { SECONDARY } from "./styles";

/** Create a Story from a prompt. */
export function NewStoryPage(props: NewStoryFormProps) {
  const text = useMessages().stories;
  return (
    <AccountFrame
      title={text.create.title}
      lead={text.create.lead}
      aside={
        <a href="/stories" className={SECONDARY}>
          {text.reader.back}
        </a>
      }
    >
      <NewStoryForm {...props} />
    </AccountFrame>
  );
}
