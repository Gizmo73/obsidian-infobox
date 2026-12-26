```yaml
order: 30
tag: NPC
images:
  - art: Standard
  - art1: Alternative
sections:
  - Bio:
      - Voice: Voice
      - Gender: gender
      - Species: species
      - Age: { formula: "(died or year) - born" }
      - Pronouns: pronouns
      - Sexuality: sexuality
      - Aliases: aliases
      - Titles: titles
  - Dates:
      - Born: born
      - Died: died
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
