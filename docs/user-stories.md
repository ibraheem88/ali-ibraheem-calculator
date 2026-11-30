# User Stories with Acceptance Criteria

Each story names the job it serves, from [jobs-to-be-done.md](jobs-to-be-done.md). Each job names its role, from [app-roles.md](app-roles.md).

## Rules that apply to every story

These rules are referred to in the acceptance criteria below.

- **Money.** There is one currency, with 2 decimal places. Amounts are shown with 2 decimals, a thousands separator and no currency symbol (for example `1,234.50`). All calculation is done in whole cents, never in floating point.
- **Amounts typed in.** An amount is digits with an optional decimal point and at most 2 decimal places (`12`, `12.5`, `12.50`, `.5`). A comma followed by 1 or 2 final digits is also read as the decimal point (`12,50` is `12.50`), because a phone set to a comma-decimal region shows a comma on its decimal keypad. A comma at the end after digits (`12,`) is accepted in the same way as `12.`, so typing `12,5` never shows an error halfway through. Any other comma is not accepted, because `1,000` could mean one thousand or one, so the app does not guess. Spaces before and after the amount are ignored. Thousands separators, currency symbols, letters and exponent notation (`1e3`) are not accepted. The largest amount allowed in any one field is `100,000.00`.
- **The people list.** The first person in the list is the Payer, who paid the bill. They are marked "Paid the bill" and cannot be removed. The list starts with the Payer named "Me". A new person is named "Person N", using the lowest number of 2 or more that no one in the list is already called, and any name can be changed. The list holds at most 50 people. Names are compared without surrounding spaces and without regard to capital letters.
- **The items list.** A new item is named "Item N", using the lowest number of 1 or more that no other item is already called, and any name can be changed. Two items may have the same name, because a receipt often has the same dish twice.
- **Tip.** The tip is a percentage from 0 to 100, with at most 2 decimal places, of the pre-tax subtotal. It is held as a whole number of basis points (hundredths of a percent, so 12.5% is 1250), so the tip calculation is also whole-number arithmetic. The tip amount is rounded to the nearest cent, with half a cent rounding up.
- **Bill total.** The bill total is the subtotal plus the tax plus the tip.
- **Rounding (largest remainder).** Work out each person's exact share and round it down to the cent. Then give the leftover cents out one at a time, starting with whoever lost the most in rounding. When two people lost the same amount, the one higher in the list goes first. In split by item mode this is done twice: once to share out the item subtotal, then again to share out the tax and tip. Both passes use each person's exact item amount (a shared item counts as its price divided by the number of people sharing it), so each share is within 2 cents of the exact amount.
- **Live results.** There is no Calculate button. The result updates whenever an input changes. While any input is missing or invalid, no shares are shown. The app never shows a result from before the last change.

## Implemented

### S-1 (serves J-2, Implemented)

As a Payer, I want to split the bill evenly between everyone, tax and tip included, so that I can settle up quickly when we have agreed to share equally.

- Given the people are Me, Sam and Kim, in even split mode, when I enter subtotal `100`, tax `0` and tip `0`, then the shares are Me `33.34`, Sam `33.33` and Kim `33.33`, and the bill total is `100.00`.
- Given 4 people in even split mode, when I enter subtotal `80.00`, tax `6.40` and tip `15`, then the summary shows subtotal `80.00`, tax `6.40`, tip (15% of 80.00) `12.00` and total `98.40`, and every person's share is `24.60`.
- Given 3 people in even split mode, when I enter subtotal `0.01`, tax `0` and tip `0`, then the shares are Me `0.01`, Person 2 `0.00` and Person 3 `0.00`.
- Given any even split result, then no two shares differ by more than `0.01`.
- Given even split mode, when I enter subtotal `0`, then I see "Subtotal must be more than 0.00" and no shares are shown.

### S-2 (serves J-1, Implemented)

As a Payer, I want to be in the people list, marked as having paid, with a line showing how much I get back, so that I know how much to collect after taking off my own share.

- Given the app has just opened, then the people list has one person, "Me", marked "Paid the bill", with no remove control.
- Given the people are Me (paid), Sam and Kim, and the bill total is `100.00` split evenly, then the result shows "Sam owes Me 33.33" and "Kim owes Me 33.33", and the line "Me paid 100.00. Own share 33.34. Gets back 66.66."
- Given any result, then the amount the Payer gets back equals the bill total minus the Payer's own share, and also equals the sum of everyone else's shares.
- Given only the Payer is in the list, when I fill in a valid bill, then I see "Add at least one more person to split the bill" and no shares are shown.
- Given I clear a person's name, then I see "Enter a name for each person" and no shares are shown.
- Given two people are named "Sam" and " sam ", then I see "Each person needs a different name" and no shares are shown.
- Given I rename "Me" to "Alex", then every result line uses "Alex", for example "Sam owes Alex 33.33".
- Given the people are Me, Person 2 and Person 3, when I remove Person 2 and add a person, then the new person is named "Person 2".
- Given the list has 49 people, when I add a person, then the list has 50 people, the add person control is disabled, and I see "Up to 50 people".
- Given the list has 50 people, when I remove one, then the add person control is enabled again.

### S-3 (serves J-3, Implemented)

As a Payer, I want to enter each item from the receipt and choose who had it, so that each person pays for what they ordered.

- Given split by item mode, then there is no subtotal field, and the subtotal is shown as the sum of the item prices.
- Given the people are Me, Sam and Kim, when I add Burger `15.00` for Sam, Pasta `20.00` for Kim and Salad `10.00` for Me, with tax `0` and tip `0`, then the subtotal is `45.00` and the shares are Me `10.00`, Sam `15.00` and Kim `20.00`.
- Given a person has no items assigned to them, then their share is `0.00`.
- Given split by item mode with no items, then I see "Add at least one item" and no shares are shown.
- Given an item price of `0`, then I see "Price must be more than 0.00" next to that item and no shares are shown.
- Given an item price is empty, then there is no error next to it, the result area says "Enter a price for each item", and no shares are shown. Item prices that are not empty follow the same rules as in S-9.
- Given I add two items without renaming them, then they are named "Item 1" and "Item 2".
- Given I clear an item's name, then I see "Enter a name for each item" and no shares are shown.
- Given two items are both named "Beer", at `6.00` each, one for Sam and one for Kim, then this is accepted, and Sam and Kim each owe `6.00`.
- Given items whose prices add up to more than `100,000.00`, then I see "The subtotal can't be more than 100,000.00" and no shares are shown.
- Given I remove an item, then the subtotal and shares update without it.

### S-4 (serves J-3, Implemented)

As a Payer, I want the app to refuse to work out the split while any item has nobody assigned, and to tell me which items, so that no item is left out or quietly spread across the group.

- Given Wine `30.00` and Dessert `8.00` have nobody assigned, then I see "Assign these items to at least one person: Wine, Dessert" and no shares are shown.
- Given that message, when I assign Wine to Sam, then the message lists only Dessert.
- Given Steak is assigned only to Kim, when I remove Kim from the people list, then Steak becomes unassigned and is listed in the message.
- Given every item is assigned, then the message is not shown.
- Given items 2 and 3 are both named "Beer" and both have nobody assigned, then the message reads "Assign these items to at least one person: Beer (item 2), Beer (item 3)", so I can tell which line is meant.

### S-5 (serves J-3, Implemented)

As a Payer, I want to assign an item to several people and have it split evenly between them, so that shared dishes are paid for by the people who shared them.

- Given the people are Me, Sam and Kim, when I add Pizza `20.00` shared by all three, with no other items, tax `0` and tip `0`, then the shares are Me `6.67`, Sam `6.67` and Kim `6.66`.
- Given Pizza `20.00` shared by Sam and Kim only, with no other items, then Sam and Kim each owe `10.00` and Me owes `0.00`.
- Given an item shared by everyone, then the item list shows it as "shared by 3", and each person's breakdown lists it as "Pizza 20.00 ÷ 3".

### S-6 (serves J-3, Implemented)

As a Payer, I want tax and tip shared in proportion to what each person ordered, so that people who ordered more also pay more of the tax and tip.

- Given Steak `60.00` for Me, Salad `20.00` for Sam and Soup `20.00` for Kim, when I enter tax `8.00` and tip `20`, then the tip is `20.00`, the bill total is `128.00`, and the shares are Me `76.80`, Sam `25.60` and Kim `25.60`.
- Given tax `0` and tip `0`, then each person's share equals the cost of their items.
- Given a person with no items, then they pay `0.00` of the tax and tip.

### S-7 (serves J-5, Implemented)

As a Group Member, I want leftover cents to be given out by the largest remainder rule, so that I can trust that nobody was made to pay extra at random.

- Given any result in either mode, then the shares add up to exactly the bill total.
- Given 3 people in even split mode with a bill total of `100.00`, then the extra cent goes to the first person in the list.
- Given Item A `10.00` for Me and Item B `20.00` for Sam, when I enter tax `1.00` and tip `0`, then the shares are Me `10.33` and Sam `20.67`. Sam gets the leftover cent of tax, even though Sam is second in the list, because Sam lost more in rounding (`0.0067` against `0.0033`).
- Given Items A, B and C at `10.00` each, one each for Me, Sam and Kim, when I enter tax `1.00` and tip `0`, then the shares are Me `10.34`, Sam `10.33` and Kim `10.33`. The three people tie, so the cent goes to the first in the list.

### S-8 (serves J-4, Implemented)

As a Group Member, I want to see how my share was worked out, so that I can check it is fair before I pay it.

- Given an even split result, then each person's breakdown shows the bill total divided by the number of people, rounded down, for example "100.00 ÷ 3 = 33.33". If the person received a leftover cent, it also shows "Rounding +0.01".
- Given a split by item result, then each person's breakdown shows: each of their items, with its price, and "÷ N" when it is shared; "Items", their item share rounded down; "Tax and tip", their share of tax and tip rounded down; "Rounding", only if they received leftover cents; and "Total", their share.
- Given the S-5 pizza example, then Kim's breakdown shows "Pizza 20.00 ÷ 3", "Items 6.66" and "Total 6.66", with no rounding line, and Me's breakdown shows "Items 6.66", "Rounding +0.01" and "Total 6.67".
- Given any breakdown, then its lines add up exactly to that person's total.
- Given any result, then the summary shows the subtotal, the tax, the tip with its percentage, and the bill total.

### S-9 (serves J-1, Implemented)

As a Payer, I want a clear message when an amount I typed is not valid, so that I never get a wrong result from a typing mistake.

These criteria apply to the subtotal, tax and item price fields.

- Given I type `abc`, `12a`, `1e3`, `1,000` or `$12`, then I see "Enter a number, like 12.50" next to the field and no shares are shown.
- Given my keypad types a decimal comma, when I type `12,50` or `12,5`, then it is accepted as `12.50`. This applies to the tip too: `12,5` is 12.5%.
- Given I am typing `12,5`, when the field holds `12,`, then no error is shown, the same as for `12.`.
- Given I type `12,345` or `1,000.50`, then I see "Enter a number, like 12.50" and no shares are shown, because a comma before 3 digits could be a thousands separator.
- Given I type `-5`, then I see "Amounts can't be negative" and no shares are shown.
- Given I type `12.345`, then I see "Use at most 2 decimal places" and no shares are shown.
- Given I type `100000`, then it is accepted. Given I type `100000.01`, or a number with 30 digits, then I see "Amounts can't be more than 100,000.00", no shares are shown and the app does not crash.
- Given I type ` 12.5 ` with spaces, then it is accepted as `12.50`.
- Given the subtotal or tax is empty, then there is no error next to the field, and the result area says what is missing, for example "Enter the tax (0 if there is none)".
- Given I type `0` for the tax, then it is accepted.

### S-10 (serves J-2, Implemented)

As a Payer, I want to enter the tip as a percentage and see the amount it comes to, so that I can match what we agreed to leave.

- Given subtotal `50.00`, when I enter tip `0`, then the tip is `0.00` and the bill total is the subtotal plus the tax.
- Given the tip is empty, then there is no error next to it, the result area says "Enter the tip (0 if there is none)", and no shares are shown.
- Given subtotal `10.10`, when I enter tip `15`, then the tip is `1.52` (1.515 rounded half up).
- Given subtotal `40.00`, when I enter tip `12.5`, then the tip is `5.00`.
- Given I enter tip `100`, then it is accepted. Given I enter tip `100.01`, then I see "Tip can't be more than 100%" and no shares are shown.
- Given I enter tip `-10`, `abc` or `15.555`, then I see the same messages as in S-9, and no shares are shown.
- Given a tax of `8.00`, then the tip is worked out on the subtotal only, not on the subtotal plus tax.

### S-11 (serves J-1, Implemented)

As a Payer, I want to change anything after a result or an error and see the result update straight away, so that I can fix mistakes without starting over.

- Given a result for 3 people, when I add a 4th person, then the shares are worked out again for 4 people straight away.
- Given a result, when I change the tip from `15` to `20`, then the tip, the total and every share update straight away.
- Given a result, when I change the subtotal to `abc`, then the result disappears and the error is shown. The old result is not left on screen.
- Given an error is shown, when I correct the input, then the error disappears and the result is shown.
- Given I have entered items in split by item mode, when I switch to even split and back again, then my items and who they are assigned to are still there. The same is true of the even split subtotal when I switch the other way.
- Given I have entered the tax and tip, when I switch mode, then the tax and tip are kept.
- Given I am in split by item mode and the even split subtotal holds `abc` from earlier, then no error is shown for it and the result is not blocked, because only the current mode's inputs count.

### S-12 (serves J-4, Implemented)

As a Group Member, I want the Payer to be able to send me the result and my breakdown as a message, so that I can check my share on my own phone.

- Given no result is shown, then there is no "Copy summary" button.
- Given the people are Me (paid), Sam and Kim, and an even split of subtotal `100`, tax `0` and tip `0`, when the Payer taps "Copy summary", then this text is copied and I see "Copied":

  ```
  Bill split (even)
  Subtotal 100.00
  Tax 0.00
  Tip (0% of 100.00) 0.00
  Total 100.00

  Sam owes Me 33.33
  Kim owes Me 33.33
  Me paid 100.00. Own share 33.34. Gets back 66.66.

  Me: 33.34
    100.00 ÷ 3 = 33.33
    Rounding +0.01
  Sam: 33.33
    100.00 ÷ 3 = 33.33
  Kim: 33.33
    100.00 ÷ 3 = 33.33
  ```

- Given a split by item result, then the heading reads "Bill split (by item)", and each person's lines are the S-8 breakdown lines: one line for each of their items, "Items", "Tax and tip" and, if they received leftover cents, "Rounding". A person with no items has the line "No items".
- Given a tip of `12.5`, then the tip line reads "Tip (12.5% of …)".
- Given the browser refuses to copy (it blocks both the Clipboard API and the older copy command), when the Payer taps "Copy summary", then I do not see "Copied". Instead I see "Couldn't copy. Select the text below and copy it." and the summary is shown in a text box that can be selected.

## Not implemented

### S-13 (serves J-1, Not implemented)

As a Payer, I want my bill to still be there if I reload the page or switch apps, so that I don't have to type it in again.

- Given I have entered a bill, when I reload the page, then all of my inputs and the result are restored.

### S-14 (serves J-3, Not implemented)

As a Payer, I want to split a shared item unevenly, for example 2 slices out of 3, so that people pay for how much of it they had.

- Given Pizza `30.00` shared by Sam (2 parts) and Kim (1 part), then Sam's item share is `20.00` and Kim's is `10.00`.

### S-15 (serves J-2, Not implemented)

As a Payer, I want to enter the tip as an amount, or as a percentage of the total after tax, so that I can match how my restaurant or country works out tips.

- Given subtotal `100.00` and tax `10.00`, when I choose "tip on total after tax" and enter `10`, then the tip is `11.00`.
