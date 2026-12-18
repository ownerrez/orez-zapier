## 1.0.8

The Quote ID and Inquiry ID choices in Add Tag and Remove Tag ask OwnerRez for `since_utc` in place of `created_since_utc`, so they keep loading after OwnerRez API v2 starts rejecting unknown query parameters on January 5, 2027. Each choice now shows the guest name and dates, or the ORQ or ORI ID, in place of the quote or inquiry name, which OwnerRez never sends.

## 1.0.7

Dependency security updates. No changes to triggers, actions, or searches.
