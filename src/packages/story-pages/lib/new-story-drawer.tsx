"use client";

import { useCallback, useState } from "react";
import { useMessages } from "../../i18n/client";
import { Drawer } from "../../ui/index";
import { NewStoryArt } from "./new-story-art";
import { NewStoryForm, type NewStoryFormProps } from "./new-story-form";
import { PRIMARY } from "./styles";

interface NewStoryDrawerProps {
  form: NewStoryFormProps;
  /** Open on arrival, e.g. from a link to /stories?new. */
  defaultOpen?: boolean;
}

/** The New Story pill and the wide drawer with the create form. */
export function NewStoryDrawer({ form, defaultOpen = false }: NewStoryDrawerProps) {
  const text = useMessages().stories;
  const [open, setOpen] = useState(defaultOpen);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={PRIMARY}
      >
        {text.newStory}
      </button>
      <Drawer
        open={open}
        onClose={close}
        closeLabel={text.create.close}
        size="wide"
        title={
          <>
            {text.create.titleLead}{" "}
            <span className="text-muted-display">{text.create.titleAccent}</span>
          </>
        }
        description={text.create.lead}
        art={<NewStoryArt />}
      >
        <NewStoryForm {...form} onCancel={close} />
      </Drawer>
    </>
  );
}
