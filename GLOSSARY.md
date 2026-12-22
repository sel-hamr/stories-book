# Stories Book

Personalised children's stories, generated with AI, in which a parent's own children are the heroes.

## Language

### People

**Parent**:
The adult who owns the **Account** and acts on behalf of every **Child Profile** in it.
_Avoid_: User, customer, member

**Account**:
The login identity of a **Parent**; the only thing that signs in. Children never have one.
_Avoid_: Profile, user

**Admin**:
An **Account** that also runs the business through the admin panel, with every admin power.
_Avoid_: Staff, moderator, superuser, owner (for the role)

**Test Account**:
A seeded **Account** on a reserved domain that a developer signs in to without a password, only in development, never in production.
_Avoid_: Demo user, fake account

**Child Profile**:
A child described inside an **Account** (name, birth date, preferences), who can star in **Stories**.
_Avoid_: Kid account, child user

**Avatar**:
An illustrated character derived from a child's photo for one **Story**, used to draw that child consistently across its pages and inherited by later **Chapters** of its **Series**. The photo itself is not kept.

**Secondary Character**:
A character in a **Story** described only in text (a pet, a grandparent, a friend), with no **Avatar**.
_Avoid_: Side character, extra
_Avoid_: Photo, picture, portrait

### Stories

**Story**:
A narrative starring one or more **Child Profiles** through their **Avatars**, owned by one **Account**.
_Avoid_: Book, tale

**Series**:
An ordered group of **Stories** that continue one another, each being one **Chapter**.
_Avoid_: Saga, collection

**Chapter**:
A **Story**'s position in a **Series**; a continuation is a new Chapter, never added pages.
_Avoid_: Part, episode, sequel

**Illustration Style**:
The visual look applied to every illustration of a **Story** (e.g. watercolor, cartoon), chosen from a list an admin maintains.
_Avoid_: Art style, theme

**Tone**:
The narrative mood of a **Story** (e.g. adventure, funny, bedtime).
_Avoid_: Mood, genre

**Theme**:
A ready-made premise a **Parent** picks to start a **Story** instead of writing their own prompt.
_Avoid_: Template, category

**Narration**:
A **Story** read aloud page by page by a synthetic voice, added by a Pro **Parent** to a finished Story for its admin-set **Credits** and played in the reader.
_Avoid_: Audiobook, voice-over, TTS (in UI)

**Public Story**:
A **Series** (or a lone **Story**) its owner has published for anyone to read, Avatars visible and each child shown by real name or **Pseudonym**.
_Avoid_: Shared story, community story

**Pseudonym**:
The name that replaces a child's real name throughout a **Public Story**, by plain text substitution (no AI), along with any other spellings of the name the **Parent** lists.
_Avoid_: Nickname, alias

**Report**:
A reader's complaint against a **Public Story**, with a reason, which can hide it until an admin reviews it.
_Avoid_: Flag, complaint

**Remix**:
A new **Story** in another **Account**, forked from a **Public Story** and recast with that Account's own **Child Profiles**, crediting both the first original and the Story it came from directly.
_Avoid_: Copy, clone, fork (in UI)

### Commerce

**Plan**:
A named bundle of limits, features and price (e.g. Free, Pro) that an **Account** is on; editable by an admin.
_Avoid_: Tier, package, subscription (for the bundle itself)

**Plan Version**:
A published snapshot of a **Plan**'s limits, features and price; an **Account** stays on its version until an admin migrates it.

**Subscription**:
An **Account**'s paid period on a **Plan Version**, monthly or yearly, renewed automatically or prepaid.
_Avoid_: Membership

**Credit**:
The single unit an **Account** spends to generate; each action (a Story of a given length, narration) costs a number of Credits an admin sets.
_Avoid_: Token, point, quota (for the unit)

**Plan Credits**:
The **Credits** an **Account** gets from its **Plan Version** (Free's welcome Credits, Pro's monthly ones); spent first, reset monthly, forfeited on downgrade.

**Pack Credits**:
The **Credits** from **Credit Packs** and Admin gifts; spent after **Plan Credits**, never reset.

**Credit Pack**:
Credits bought once, outside any **Subscription**; they never reset and are spent after the **Plan**'s monthly Credits.
_Avoid_: Top-up (in UI), bundle

**Override**:
An admin's change to one **Account**'s limits or Credits that departs from its **Plan Version**.

**Checkout**:
One payment an **Account** starts with the payment provider for a **Plan Version** or **Credit Pack**, pending until the provider reports it paid or failed; renewals of a **Subscription** are reported against it.
_Avoid_: Order (that is a **Printed Book**'s), transaction, payment session

**Prepaid Period**:
A **Subscription** period paid in advance by bank transfer or YouCan Pay, never charged again: the **Parent** is reminded 7 days before it ends and pays the next one, or the **Account** goes back to Free.
_Avoid_: Manual subscription, one-off Pro

**Pending Payment**:
A bank transfer **Checkout** whose receipt awaits an **Admin**'s decision; nothing is granted until it is validated, and a rejection gives the **Parent** a reason.
_Avoid_: Unconfirmed order, manual payment

**Transfer Reference**:
The unique code (e.g. `SB-4F7K2`) a **Parent** writes in a bank transfer's label so an **Admin** can match the money to its **Checkout**.
_Avoid_: Order number, transaction id

**Printed Book**:
A physical copy of a **Story**, or of several **Chapters** of its **Series** in one book, ordered by a **Parent**, printed and delivered by the business itself; each one is an order (`PB-4F7K2Q`) moving from Awaiting payment to Delivered or Cancelled.
_Avoid_: Hardcopy, physical version

**Deposit**:
The ~30% of a cash on delivery **Printed Book**'s price paid online before printing; kept when the **Parent** refuses the parcel.
_Avoid_: Down payment, advance

**Cash collected**:
An **Admin**'s mark that the courier received the rest of a cash on delivery **Printed Book**'s price; it is what makes the order Delivered.
