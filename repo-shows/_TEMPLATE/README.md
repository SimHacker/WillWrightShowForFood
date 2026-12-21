# Repo Show template

Copy this directory to start a new episode. GLANCE.yml holds the navigation and metadata, CARD.yml
the interface, and this README the same navigation for people. The format is defined in
[repo-show-format.md](../../process/repo-show-format.md#description-scaffolding).

Each show is a directory with a SHOW file and advertisements at several levels of detail.
Audience members' ticket pull requests copy from the [audience/](audience/) template. Start small:
seed the show as `<name>.yml` with a README for people, and promote it to SHOW.yml when it's
ready to run.

## Read in this order

1. README.md
2. `<name>.yml`, or SHOW.yml once it exists
3. SHOW.yml
4. CARD.yml
5. GLANCE.yml
6. ROOM.yml
7. [audience/](audience/)

## See also

- [audience/](audience/): the template for each audience member's ticket pull request
- [will-wright-premiere/](../will-wright-premiere/): the flagship worked example
- [repo-show-format.md](../../process/repo-show-format.md): the format itself
- [skills/repo-show/](../../skills/repo-show/): the skill that runs a show
