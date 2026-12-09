import StoreLayout from "./(store)/layout";
import StoreNotFound from "./(store)/not-found";

// unmatched URLs: no store layout above this, so add it
export default function NotFound() {
  return <StoreLayout><StoreNotFound /></StoreLayout>;
}
