# App Roles

The app is a bill splitter for a group that has eaten out together. One person pays the whole bill, and the app works out what everyone else owes them, including tax and tip.

The app has no accounts and no backend. Everyone uses the same screen, usually the Payer's phone passed around the table or a screenshot the Payer sends. Because of this, the "must never" statements below are guarantees about the calculation and what it shows. They are not access permissions.

## Payer

A **Payer** is the person in the group who paid the whole restaurant bill on their own card and now has to get the money back from everyone else. This usually happens at the table or soon after, on a phone, with the receipt in hand. They can add the people who shared the meal and choose between splitting evenly and splitting by what each person ordered. For an even split, they enter the pre-tax subtotal. For a split by item, they enter each item and assign it to one or more people, and the subtotal is the sum of the items. In both cases they enter the tax as an amount from the receipt and the tip as a percentage of the pre-tax subtotal, and then see how much each person owes. They must never be shown shares that add up to more or less than the bill total, a result while any item is still unassigned, or a result worked out from invalid input such as a negative amount, a missing amount or a split between zero people.

## Group Member

A **Group Member** is someone who shared the meal but did not pay, and now owes the Payer money. They see the result on the Payer's screen or in a message from the Payer, and they want to check that their amount is fair before they pay it, especially if they ordered less than the others or skipped drinks. They can see their own share broken down into the items assigned to them, their part of the tax and tip, and any rounding cent added to their share. They must never be charged for an item that was not assigned to them, or be given an amount without a way to see how it was worked out.

## How the roles differ

| | Payer | Group Member |
| :-- | :-- | :-- |
| Relationship to the bill | Paid all of it, and is owed money | Owes part of it |
| What they need from the app | A full, correct list of who owes what, so they can collect it | Confidence that their own amount is fair |
| What they do in the app | Enters the bill, the people and the items, and chooses the split method | Reads the result and checks their own breakdown |
| Main risk to them | Collects less than they paid because shares don't add up, or rounding loses cents | Pays for someone else's order, or gets a rounded amount they can't explain |
