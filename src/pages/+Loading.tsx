
export default {
  layout: LoadingLayout,
  component: LoadingComponent
};

function LoadingLayout() {
  return (
    <div className="flex items-center justify-center w-full h-full min-h-screen">
      <span className="loading loading-spinner loading-lg text-primary"></span>
    </div>
  );
}

function LoadingComponent() {
  return (
    <div className="flex items-center justify-center p-8 w-full h-full">
      <span className="loading loading-spinner loading-md text-primary"></span>
    </div>
  );
}
