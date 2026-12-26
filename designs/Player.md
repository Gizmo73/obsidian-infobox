```yaml
order: 20
tag: Character
images:
  - art
sections:
  - Bio:
      - Aliases: aliases
      - Titles: titles
      - Species: species
      - Gender: gender
      - Pronouns: pronouns
      - Sexuality: sexuality
      - Class: class
      - Age: { formula: "(died or year) - born" }
  - Family-:
      - Mother: mother
      - Father: father
      - Married: { lineage: marriages }
      - Children: { lineage: children }
      - Raised by: raised by
  - Info:
      - Languages: languages
      - Occupations: occupation
      - Organisations: organisations
      - Religions: religions
      - Condition: condition
      - Current Location: currentLocation
```
