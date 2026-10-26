import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type SearchBoxProps = {
  /** Vorbelegung, z. B. die aktuelle Suchanfrage auf /search. */
  defaultValue?: string;
  placeholder?: string;
  className?: string;
};

/**
 * Schlichtes GET-Formular auf /search — kein Client-State, kein JS nötig.
 * Wird nirgends automatisch eingebunden; in Navbar/Footer einhängen, wo
 * gewünscht.
 */
export function SearchBox({
  defaultValue = "",
  placeholder = "Website durchsuchen …",
  className,
}: SearchBoxProps) {
  return (
    <form action="/search" method="get" role="search" className={cn("flex gap-2", className)}>
      <label htmlFor="site-search" className="sr-only">
        Suchbegriff
      </label>
      <Input
        id="site-search"
        type="search"
        name="q"
        defaultValue={defaultValue}
        placeholder={placeholder}
        autoComplete="off"
        className="flex-1"
      />
      <Button type="submit">Suchen</Button>
    </form>
  );
}

export default SearchBox;
