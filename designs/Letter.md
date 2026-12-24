```yaml
order: 80
tag: Letter
sections:
  - Details:
      - Previous Letter: previousLetter
      - Next Letter: nextLetter
      - In Possession Of: holder
      - Delivery Due Date: { formula: "[fc-date.day] + ' ' + [fc-date.month]" }
      - Status: letterStatus
```
