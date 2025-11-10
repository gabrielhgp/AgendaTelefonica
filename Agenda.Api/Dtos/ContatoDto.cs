namespace Agenda.Api.Dtos
{
    public record ContatoDto(string Nome, int Idade, List<string>? Telefones);
}
